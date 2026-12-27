import { randomUUID } from "node:crypto";
import type { Person } from "./auth";
import { getCall, listCalls, type CallRow } from "./calls";
import { pinnedList, salespersonCallView } from "./coaching";
import { sql } from "./db";
import { MAX_PINNED_ITEMS } from "./limits";
import { asStringList } from "./validate";

export const PIN_CAP_MESSAGE = "You already have 12 pinned suggestions. Unpin one before you pin another.";

export type SalespersonPin = {
  id: string;
  person_id: string;
  call_id: string;
  item_text: string;
  pinned_at: string;
};

export type SuggestionItem = {
  text: string;
  source: "coach" | "pin" | "latest";
  pinId: string | null;
  callId: string | null;
};

export function normalizeSuggestion(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function alreadyShown(shown: string[], text: string): boolean {
  const key = normalizeSuggestion(text);
  return key !== "" && shown.some((item) => normalizeSuggestion(item) === key);
}

export async function listPins(personId: string): Promise<SalespersonPin[]> {
  return sql<SalespersonPin>(
    `select id, person_id, call_id, item_text, pinned_at
       from salesperson_pins
      where person_id = $1
      order by pinned_at desc`,
    [personId],
  );
}

export function latestReleasedImprovements(calls: CallRow[]): { callId: string; items: string[] } | null {
  const released = calls
    .filter((call) => call.status === "feedback_ready")
    .sort((left, right) => {
      const leftTime = new Date(left.released_at ?? left.created_at).getTime();
      const rightTime = new Date(right.released_at ?? right.created_at).getTime();
      return rightTime - leftTime;
    });
  const latest = released[0];
  if (!latest) return null;
  const items = asStringList(latest.improvements_released)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);
  if (items.length === 0) return null;
  return { callId: latest.id, items };
}

export function buildSuggestionList(person: Person, pins: SalespersonPin[], calls: CallRow[]): SuggestionItem[] {
  const shown: string[] = [];
  const items: SuggestionItem[] = [];

  for (const text of pinnedList(person)) {
    if (alreadyShown(shown, text)) continue;
    shown.push(text);
    items.push({ text, source: "coach", pinId: null, callId: null });
  }

  for (const pin of pins) {
    if (alreadyShown(shown, pin.item_text)) continue;
    shown.push(pin.item_text);
    items.push({ text: pin.item_text, source: "pin", pinId: pin.id, callId: pin.call_id });
  }

  if (pins.length === 0) {
    const latest = latestReleasedImprovements(calls);
    if (latest) {
      for (const text of latest.items) {
        if (alreadyShown(shown, text)) continue;
        shown.push(text);
        items.push({ text, source: "latest", pinId: null, callId: latest.callId });
      }
    }
  }

  return items;
}

export async function suggestionsFor(person: Person): Promise<SuggestionItem[]> {
  const [pins, calls] = await Promise.all([listPins(person.id), listCalls({ salespersonId: person.id })]);
  return buildSuggestionList(person, pins, calls);
}

export function releasedImprovementMatch(call: CallRow, item: string): string | null {
  if (call.status !== "feedback_ready") return null;
  const wanted = item.trim();
  if (!wanted) return null;
  const view = salespersonCallView(call);
  const match = (view?.improvements ?? []).find((entry) => entry.trim() === wanted);
  return match ?? null;
}

export async function pinReleasedImprovement(person: Person, callId: string, item: string): Promise<
  | { ok: true }
  | { ok: false; status: number; error: string }
> {
  const call = await getCall(callId);
  if (!call || call.salesperson_id !== person.id) {
    return { ok: false, status: 404, error: "Not found" };
  }
  const matched = releasedImprovementMatch(call, item);
  if (!matched) {
    return { ok: false, status: 400, error: "Pin an improvement from feedback Chris has already released." };
  }
  const existing = await sql<{ id: string }>(
    "select id from salesperson_pins where person_id = $1 and call_id = $2 and item_text = $3",
    [person.id, call.id, matched],
  );
  if (existing[0]) return { ok: true };
  const count = await sql<{ n: string }>("select count(*)::text as n from salesperson_pins where person_id = $1", [person.id]);
  if (Number(count[0]?.n ?? 0) >= MAX_PINNED_ITEMS) {
    return { ok: false, status: 409, error: PIN_CAP_MESSAGE };
  }
  await sql(
    "insert into salesperson_pins (id, person_id, call_id, item_text) values ($1, $2, $3, $4)",
    [randomUUID(), person.id, call.id, matched],
  );
  return { ok: true };
}

export async function unpinReleasedImprovement(person: Person, callId: string, item: string): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `delete from salesperson_pins
      where person_id = $1 and call_id = $2 and item_text = $3
      returning id`,
    [person.id, callId, item.trim()],
  );
  return Boolean(rows[0]);
}

export async function removePin(personId: string, pinId: string): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    "delete from salesperson_pins where id = $1 and person_id = $2 returning id",
    [pinId, personId],
  );
  return Boolean(rows[0]);
}
