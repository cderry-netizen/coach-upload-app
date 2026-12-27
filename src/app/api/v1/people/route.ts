import { noStore } from "@/lib/auth";
import { requireApiToken } from "@/lib/apiAuth";
import { listApiPeople } from "@/lib/importCalls";

export async function GET(request: Request) {
  const denied = await requireApiToken(request);
  if (denied) return denied;
  const people = await listApiPeople();
  return Response.json({ people }, { headers: noStore() });
}
