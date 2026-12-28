import { randomUUID } from "node:crypto";
import { noStore, requirePersonRequest } from "@/lib/auth";
import { getSalesperson } from "@/lib/calls";
import { sql } from "@/lib/db";
import { hashSecretToken, newSecretToken } from "@/lib/passwords";
import { publicOrigin } from "@/lib/sessions";
import { isUuid } from "@/lib/validate";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePersonRequest(request);
  if (!auth.ok) return auth.response;
  if (!auth.person || auth.person.role !== "coach") {
    return Response.json({ error: "Coach only." }, { status: 403, headers: noStore() });
  }
  const { id } = await context.params;
  if (!isUuid(id)) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const person = await getSalesperson(id);
  if (!person) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  if (!person.email) {
    return Response.json({ error: "Add a sign-in email before creating a link." }, { status: 400, headers: noStore() });
  }

  const token = newSecretToken();
  await sql("delete from setup_tokens where person_id = $1 and used_at is null", [person.id]);
  await sql(
    `insert into setup_tokens (id, person_id, token_hash, expires_at)
     values ($1, $2, $3, now() + interval '14 days')`,
    [randomUUID(), person.id, hashSecretToken(token)],
  );
  const url = `${publicOrigin(request)}/setup?token=${token}`;
  return Response.json({ ok: true, url }, { headers: noStore() });
}
