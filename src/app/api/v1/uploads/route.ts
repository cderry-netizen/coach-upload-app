import { noStore } from "@/lib/auth";
import { requireApiToken } from "@/lib/apiAuth";
import { apiCall, listCalls } from "@/lib/calls";

export async function GET(request: Request) {
  const denied = await requireApiToken(request);
  if (denied) return denied;
  const url = new URL(request.url);
  const sinceRaw = url.searchParams.get("since");
  let since: string | undefined;
  if (sinceRaw) {
    const date = new Date(sinceRaw);
    if (Number.isNaN(date.getTime())) {
      return Response.json({ error: "since must be a timestamp." }, { status: 400, headers: noStore() });
    }
    since = date.toISOString();
  }
  const calls = await listCalls({ since });
  return Response.json({ uploads: calls.map(apiCall) }, { headers: noStore() });
}
