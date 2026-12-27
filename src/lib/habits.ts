import { randomUUID } from "node:crypto";
import type { CallRow } from "./calls";
import { sql } from "./db";
import { MAX_HABIT_CHARS } from "./limits";
import { asStringList, cleanText } from "./validate";

export type SalespersonHabit = {
  id: string;
  person_id: string;
  body: string;
  created_at: string;
  updated_at: string;
};

export type HabitEntry = {
  id: string;
  text: string;
  source: "coach" | "self";
  at: string;
  callId: string | null;
  callHref: string | null;
};

export function cleanHabit(value: unknown): string | null {
  return cleanText(value, MAX_HABIT_CHARS);
}

export async function listHabits(personId: string): Promise<SalespersonHabit[]> {
  return sql<SalespersonHabit>(
    `select id, person_id, body, created_at, updated_at
       from salesperson_habits
      where person_id = $1
      order by created_at desc`,
    [personId],
  );
}

export function combinedHabits(
  calls: CallRow[],
  habits: SalespersonHabit[],
  callHref: (callId: string) => string,
): HabitEntry[] {
  const entries: HabitEntry[] = [];
  for (const habit of habits) {
    entries.push({
      id: habit.id,
      text: habit.body,
      source: "self",
      at: habit.created_at,
      callId: null,
      callHref: null,
    });
  }
  for (const call of calls) {
    if (call.status !== "feedback_ready") continue;
    const at = call.released_at ?? call.created_at;
    for (const [index, text] of asStringList(call.improvements_released).entries()) {
      const trimmed = text.trim();
      if (!trimmed) continue;
      entries.push({
        id: `${call.id}:${index}`,
        text: trimmed,
        source: "coach",
        at,
        callId: call.id,
        callHref: callHref(call.id),
      });
    }
  }
  return entries.sort((left, right) => new Date(right.at).getTime() - new Date(left.at).getTime());
}

export async function addHabit(personId: string, body: string): Promise<void> {
  await sql(
    "insert into salesperson_habits (id, person_id, body) values ($1, $2, $3)",
    [randomUUID(), personId, body],
  );
}

export async function updateOwnHabit(personId: string, habitId: string, body: string): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `update salesperson_habits
        set body = $3, updated_at = now()
      where id = $1 and person_id = $2
      returning id`,
    [habitId, personId, body],
  );
  return Boolean(rows[0]);
}

export async function deleteHabit(personId: string, habitId: string): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    "delete from salesperson_habits where id = $1 and person_id = $2 returning id",
    [habitId, personId],
  );
  return Boolean(rows[0]);
}
