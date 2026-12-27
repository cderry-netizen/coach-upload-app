import { noStore, requirePersonRequest } from "@/lib/auth";
import { pinReleasedImprovement } from "@/lib/pins";
import { isUuid } from "@/lib/validate";

export async function POST(request: Request) {
  const auth = await requirePersonRequest(request);
  if (!auth.ok) return auth.response;
  if (!auth.person || auth.person.role !== "salesperson") {
    return Response.json({ error: "Salespeople only." }, { status: 403, headers: noStore() });
  }
  const body = (await request.json().catch(() => null)) as { callId?: unknown; item?: unknown } | null;
  const callId = typeof body?.callId === "string" ? body.callId : "";
  const item = typeof body?.item === "string" ? body.item : "";
  if (!isUuid(callId) || item.trim() === "") {
    return Response.json({ error: "Choose a released improvement to pin." }, { status: 400, headers: noStore() });
  }
  const result = await pinReleasedImprovement(auth.person, callId, item);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status, headers: noStore() });
  }
  return Response.json({ ok: true }, { headers: noStore() });
}
