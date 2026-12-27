import { noStore } from "@/lib/auth";
import { requireApiToken } from "@/lib/apiAuth";
import { apiCall } from "@/lib/calls";
import { findSalespersonId, parseImportCall, upsertImportedCall } from "@/lib/importCalls";

export async function POST(request: Request) {
  const denied = await requireApiToken(request);
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  const parsed = await parseImportCall(body);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: parsed.status, headers: noStore() });
  }
  const personId = await findSalespersonId(parsed.value.personEmail);
  if (!personId) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const saved = await upsertImportedCall(personId, parsed.value);
  return Response.json(
    { upload: apiCall(saved.call), created: saved.created },
    { status: saved.created ? 201 : 200, headers: noStore() },
  );
}
