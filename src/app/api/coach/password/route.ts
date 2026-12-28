import { noStore, requirePersonRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { hashPassword, passwordMeetsRules } from "@/lib/passwords";

export async function POST(request: Request) {
  const auth = await requirePersonRequest(request);
  if (!auth.ok) return auth.response;
  if (!auth.person || auth.person.role !== "coach") {
    return Response.json({ error: "Coach only." }, { status: 403, headers: noStore() });
  }
  const body = (await request.json().catch(() => null)) as { password?: unknown; confirm?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  const confirm = typeof body?.confirm === "string" ? body.confirm : "";
  if (!passwordMeetsRules(password)) {
    return Response.json({ error: "Use a password of at least 8 characters." }, { status: 400, headers: noStore() });
  }
  if (password !== confirm) {
    return Response.json({ error: "The passwords do not match." }, { status: 400, headers: noStore() });
  }
  await sql("update people set password_hash = $1 where id = $2 and role = 'coach' and active = true", [
    hashPassword(password),
    auth.person.id,
  ]);
  return Response.json({ ok: true }, { headers: noStore() });
}
