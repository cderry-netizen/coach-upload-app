import { noStore, requirePersonRequest } from "@/lib/auth";
import { getSalesperson } from "@/lib/calls";
import { removePin } from "@/lib/pins";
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
  const body = (await request.json().catch(() => null)) as { pinId?: unknown } | null;
  const pinId = typeof body?.pinId === "string" ? body.pinId : "";
  if (!isUuid(pinId)) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const removed = await removePin(person.id, pinId);
  if (!removed) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  return Response.json({ ok: true }, { headers: noStore() });
}
