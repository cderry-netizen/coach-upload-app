import { randomUUID } from "node:crypto";
import { noStore, requirePersonRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { optionalCompany, optionalEmail, requiredName } from "@/lib/validate";

export async function POST(request: Request) {
  const auth = await requirePersonRequest(request);
  if (!auth.ok) return auth.response;
  if (!auth.person || auth.person.role !== "coach") {
    return Response.json({ error: "Coach only." }, { status: 403, headers: noStore() });
  }
  const body = (await request.json().catch(() => null)) as {
    name?: unknown;
    company?: unknown;
    email?: unknown;
  } | null;
  const name = requiredName(body?.name);
  if (!name) {
    return Response.json({ error: "Enter a name." }, { status: 400, headers: noStore() });
  }
  const company = optionalCompany(body?.company);
  const email = body?.email ? optionalEmail(body.email) : null;
  if (body?.email && !email) {
    return Response.json({ error: "Enter a valid email, or leave it blank." }, { status: 400, headers: noStore() });
  }
  if (email) {
    const existing = await sql("select id from people where lower(email) = lower($1)", [email]);
    if (existing[0]) {
      return Response.json({ error: "That email is already on the list." }, { status: 409, headers: noStore() });
    }
  }
  const id = randomUUID();
  await sql(
    "insert into people (id, name, company, role, email) values ($1, $2, $3, 'salesperson', $4)",
    [id, name, company, email],
  );
  return Response.json({ ok: true, id }, { headers: noStore() });
}
