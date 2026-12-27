import { noStore, requirePersonRequest } from "@/lib/auth";
import { getSalesperson } from "@/lib/calls";
import { sql } from "@/lib/db";
import { isUuid, parsePinnedList } from "@/lib/validate";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePersonRequest(request);
  if (!auth.ok) return auth.response;
  if (!auth.person || auth.person.role !== "coach") {
    return Response.json({ error: "Coach only." }, { status: 403, headers: noStore() });
  }
  const { id } = await context.params;
  if (!isUuid(id)) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const person = await getSalesperson(id);
  if (!person) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const body = (await request.json().catch(() => null)) as { items?: unknown } | null;
  const items = parsePinnedList(body?.items);
  if (!items) {
    return Response.json({ error: "Send the Suggestions from previous calls list." }, { status: 400, headers: noStore() });
  }
  await sql("update people set before_next_call = $2::jsonb where id = $1 and role = 'salesperson'", [
    id,
    JSON.stringify(items),
  ]);
  return Response.json({ ok: true, items }, { headers: noStore() });
}
