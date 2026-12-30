import { noStore } from "./auth";
import { apiTokenDiagnostic, apiTokenFailure } from "./token";

export async function requireApiToken(request: Request): Promise<Response | null> {
  const reason = await apiTokenFailure(request);
  if (!reason) return null;
  console.error("api auth failed", reason);
  const diagnostic = await apiTokenDiagnostic(request);
  return Response.json(
    { error: "Unauthorized", reason, ...diagnostic },
    { status: 401, headers: noStore() },
  );
}
