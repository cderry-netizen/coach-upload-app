import { noStore } from "@/lib/auth";
import { requireApiToken } from "@/lib/apiAuth";
import { apiCall, getCall } from "@/lib/calls";
import { isUuid } from "@/lib/validate";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireApiToken(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!isUuid(id)) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const call = await getCall(id);
  if (!call) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  return Response.json({ upload: apiCall(call) }, { headers: noStore() });
}
