import { noStore } from "@/lib/auth";
import { sql } from "@/lib/db";
import { hashPassword, hashSecretToken, passwordMeetsRules } from "@/lib/passwords";
import { createSession, SESSION_DAYS, sessionCookie } from "@/lib/sessions";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    token?: unknown;
    password?: unknown;
    confirm?: unknown;
  } | null;
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const confirm = typeof body?.confirm === "string" ? body.confirm : "";
  if (!/^[a-f0-9]{64}$/.test(token)) {
    return Response.json(
      { error: "This sign-in link is invalid, expired, or already used. Ask your coach for a fresh link." },
      { status: 400, headers: noStore() },
    );
  }
  if (!passwordMeetsRules(password)) {
    return Response.json({ error: "Use a password of at least 8 characters." }, { status: 400, headers: noStore() });
  }
  if (password !== confirm) {
    return Response.json({ error: "The passwords do not match." }, { status: 400, headers: noStore() });
  }

  const rows = await sql<{ id: string; person_id: string; role: "coach" | "salesperson" }>(
    `select t.id, t.person_id, p.role
       from setup_tokens t
       join people p on p.id = t.person_id
      where t.token_hash = $1
        and t.used_at is null
        and t.expires_at > now()
        and p.active = true`,
    [hashSecretToken(token)],
  );
  const setup = rows[0];
  if (!setup) {
    return Response.json(
      { error: "This sign-in link is invalid, expired, or already used. Ask your coach for a fresh link." },
      { status: 400, headers: noStore() },
    );
  }

  const updated = await sql<{ id: string }>(
    `update setup_tokens
        set used_at = now()
      where id = $1 and used_at is null and expires_at > now()
      returning id`,
    [setup.id],
  );
  if (!updated[0]) {
    return Response.json(
      { error: "This sign-in link is invalid, expired, or already used. Ask your coach for a fresh link." },
      { status: 400, headers: noStore() },
    );
  }

  await sql("update people set password_hash = $1 where id = $2 and active = true", [
    hashPassword(password),
    setup.person_id,
  ]);
  await sql("delete from sessions where person_id = $1", [setup.person_id]);
  const session = await createSession(setup.person_id);
  return Response.json(
    { ok: true, redirect: setup.role === "coach" ? "/coach" : "/me" },
    {
      headers: {
        ...noStore(),
        "set-cookie": sessionCookie(session, request, SESSION_DAYS * 24 * 60 * 60),
      },
    },
  );
}
