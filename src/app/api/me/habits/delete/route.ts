import { noStore, requirePersonRequest } from "@/lib/auth";
import { deleteHabit } from "@/lib/habits";
import { isUuid } from "@/lib/validate";

export async function POST(request: Request) {
  const auth = await requirePersonRequest(request);
  if (!auth.ok) return auth.response;
  if (!auth.person || auth.person.role !== "salesperson") {
    return Response.json({ error: "Salespeople only." }, { status: 403, headers: noStore() });
  }
  const payload = (await request.json().catch(() => null)) as { id?: unknown } | null;
  const id = typeof payload?.id === "string" ? payload.id : "";
  if (!isUuid(id)) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const removed = await deleteHabit(auth.person.id, id);
  if (!removed) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  return Response.json({ ok: true }, { headers: noStore() });
}
