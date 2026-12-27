import { noStore } from "./auth";
import { apiTokenFailure } from "./token";

export async function requireApiToken(request: Request): Promise<Response | null> {
  const reason = await apiTokenFailure(request);
  if (!reason) return null;
  console.error("api auth failed", reason);
  return Response.json({ error: "Unauthorized", reason }, { status: 401, headers: noStore() });
}
