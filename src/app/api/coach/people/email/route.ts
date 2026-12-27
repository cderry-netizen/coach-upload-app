import { noStore, requirePersonRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { isUuid, optionalEmail } from "@/lib/validate";

export async function POST(request: Request) {
  const auth = await requirePersonRequest(request);
  if (!auth.ok) return auth.response;
  if (!auth.person || auth.person.role !== "coach") {
    return Response.json({ error: "Coach only." }, { status: 403, headers: noStore() });
  }
  const body = (await request.json().catch(() => null)) as { personId?: unknown; email?: unknown } | null;
  const personId = typeof body?.personId === "string" ? body.personId : "";
  const email = optionalEmail(body?.email);
  if (!isUuid(personId) || !email) {
    return Response.json({ error: "Enter the email they use to sign in." }, { status: 400, headers: noStore() });
  }
  const existing = await sql<{ id: string }>("select id from people where lower(email) = lower($1) and id <> $2", [
    email,
    personId,
  ]);
  if (existing[0]) {
    return Response.json({ error: "That email is already on the list." }, { status: 409, headers: noStore() });
  }
  const updated = await sql<{ id: string }>(
    "update people set email = $1 where id = $2 and role = 'salesperson' and identity_key is null and active = true returning id",
    [email, personId],
  );
  if (!updated[0]) {
    return Response.json({ error: "That salesperson cannot be updated." }, { status: 404, headers: noStore() });
  }
  return Response.json({ ok: true }, { headers: noStore() });
}
