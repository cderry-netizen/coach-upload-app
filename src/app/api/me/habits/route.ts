import { noStore, requirePersonRequest } from "@/lib/auth";
import { addHabit, cleanHabit } from "@/lib/habits";

export async function POST(request: Request) {
  const auth = await requirePersonRequest(request);
  if (!auth.ok) return auth.response;
  if (!auth.person || auth.person.role !== "salesperson") {
    return Response.json({ error: "Salespeople only." }, { status: 403, headers: noStore() });
  }
  const payload = (await request.json().catch(() => null)) as { body?: unknown } | null;
  const body = cleanHabit(payload?.body);
  if (!body) {
    return Response.json({ error: "Write the habit before saving." }, { status: 400, headers: noStore() });
  }
  await addHabit(auth.person.id, body);
  return Response.json({ ok: true }, { headers: noStore() });
}
