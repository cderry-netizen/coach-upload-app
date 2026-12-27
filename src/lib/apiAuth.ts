import { noStore } from "./auth";
import { requestHasApiToken } from "./token";

export async function requireApiToken(request: Request): Promise<Response | null> {
  if (await requestHasApiToken(request)) return null;
  return Response.json({ error: "Unauthorized" }, { status: 401, headers: noStore() });
}
