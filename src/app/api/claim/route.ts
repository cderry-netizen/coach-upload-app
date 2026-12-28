import { isAppOwner, noStore, requirePersonRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { isUuid } from "@/lib/validate";

export async function POST(request: Request) {
  const auth = await requirePersonRequest(request);
  if (!auth.ok) return auth.response;
  if (auth.person) {
    return Response.json({ error: "This sign-in already has an account." }, { status: 409, headers: noStore() });
  }
  const body = (await request.json().catch(() => null)) as { personId?: unknown } | null;
  const personId = typeof body?.personId === "string" ? body.personId : "";
  if (!isUuid(personId)) {
    return Response.json({ error: "Ask your coach to add you." }, { status: 400, headers: noStore() });
  }
  const rows = await sql<{ id: string; role: "coach" | "salesperson"; identity_key: string | null; active: boolean }>(
    "select id, role, identity_key, active from people where id = $1",
    [personId],
  );
  const person = rows[0];
  if (!person || !person.active) {
    return Response.json({ error: "That account is not available." }, { status: 404, headers: noStore() });
  }
  if (!auth.identity || !auth.identityKey || person.role !== "coach" || !isAppOwner(auth.identity)) {
    return Response.json({ error: "Ask your coach to add you." }, { status: 403, headers: noStore() });
  }
  if (person.identity_key) {
    return Response.json({ error: "That account is already claimed." }, { status: 409, headers: noStore() });
  }
  const updated = await sql<{ id: string; role: string }>(
    "update people set identity_key = $1 where id = $2 and role = 'coach' and identity_key is null returning id, role",
    [auth.identityKey, personId],
  );
  if (!updated[0]) {
    return Response.json({ error: "That account is already claimed." }, { status: 409, headers: noStore() });
  }
  return Response.json({ ok: true, redirect: "/coach" }, { headers: noStore() });
}
