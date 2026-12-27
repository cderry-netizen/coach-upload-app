import { noStore, requirePersonRequest } from "@/lib/auth";
import { cleanHabit, updateOwnHabit } from "@/lib/habits";
import { isUuid } from "@/lib/validate";

export async function POST(request: Request) {
  const auth = await requirePersonRequest(request);
  if (!auth.ok) return auth.response;
  if (!auth.person || auth.person.role !== "salesperson") {
    return Response.json({ error: "Salespeople only." }, { status: 403, headers: noStore() });
  }
  const payload = (await request.json().catch(() => null)) as { id?: unknown; body?: unknown } | null;
  const id = typeof payload?.id === "string" ? payload.id : "";
  const body = cleanHabit(payload?.body);
  if (!isUuid(id) || !body) {
    return Response.json({ error: "Write the habit before saving." }, { status: 400, headers: noStore() });
  }
  const updated = await updateOwnHabit(auth.person.id, id, body);
  if (!updated) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  return Response.json({ ok: true }, { headers: noStore() });
}
