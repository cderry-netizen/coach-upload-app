import { noStore, requirePersonRequest } from "@/lib/auth";
import { getSalesperson } from "@/lib/calls";
import { deleteHabit } from "@/lib/habits";
import { isUuid } from "@/lib/validate";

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
  const payload = (await request.json().catch(() => null)) as { id?: unknown } | null;
  const habitId = typeof payload?.id === "string" ? payload.id : "";
  if (!isUuid(habitId)) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const removed = await deleteHabit(person.id, habitId);
  if (!removed) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  return Response.json({ ok: true }, { headers: noStore() });
}
