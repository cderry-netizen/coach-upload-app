import { noStore } from "@/lib/auth";
import { sql } from "@/lib/db";
import { verifyPassword } from "@/lib/passwords";
import { createSession, SESSION_DAYS, sessionCookie } from "@/lib/sessions";
import { optionalEmail } from "@/lib/validate";

const attempts = new Map<string, { count: number; resetAt: number }>();

function tooMany(key: string): boolean {
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return false;
  }
  current.count += 1;
  return current.count > 8;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  const email = optionalEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password : "";
  const key = `${email ?? "unknown"}:${request.headers.get("x-forwarded-for") ?? "local"}`;
  if (!email || password === "" || tooMany(key)) {
    await delay(400);
    return Response.json({ error: "Invalid email or password" }, { status: 401, headers: noStore() });
  }

  const rows = await sql<{ id: string; role: "coach" | "salesperson"; password_hash: string | null }>(
    `select id, role, password_hash
       from people
      where lower(email) = lower($1) and active = true`,
    [email],
  );
  const person = rows.length === 1 ? rows[0] : null;
  const ok = verifyPassword(password, person?.password_hash ?? null);
  if (!person || !ok) {
    await delay(400);
    return Response.json({ error: "Invalid email or password" }, { status: 401, headers: noStore() });
  }

  attempts.delete(key);
  const token = await createSession(person.id);
  return Response.json(
    { ok: true, redirect: person.role === "coach" ? "/coach" : "/me" },
    {
      headers: {
        ...noStore(),
        "set-cookie": sessionCookie(token, request, SESSION_DAYS * 24 * 60 * 60),
      },
    },
  );
}
