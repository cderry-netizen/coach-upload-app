import { noStore, requirePersonRequest } from "@/lib/auth";
import { getCall } from "@/lib/calls";
import { sql } from "@/lib/db";
import { isUuid, optionalFeedback, optionalScore } from "@/lib/validate";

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
  const call = await getCall(id);
  if (!call) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const body = (await request.json().catch(() => null)) as {
    score?: unknown;
    feedback?: unknown;
    release?: unknown;
  } | null;
  const score = optionalScore(body?.score);
  const feedback = optionalFeedback(body?.feedback);
  const release = body?.release === true;
  if (release && !feedback) {
    return Response.json({ error: "Write feedback before releasing it." }, { status: 400, headers: noStore() });
  }
  if (release) {
    await sql(
      `update calls
          set score = $2,
              feedback_draft = $3,
              feedback_released = $3,
              status = 'feedback_ready',
              scored_at = coalesce(scored_at, now()),
              released_at = now()
        where id = $1`,
      [id, score, feedback],
    );
  } else {
    await sql(
      `update calls
          set score = $2,
              feedback_draft = $3,
              status = case when status = 'feedback_ready' then status else 'scored' end,
              scored_at = coalesce(scored_at, now())
        where id = $1`,
      [id, score, feedback],
    );
  }
  return Response.json({ ok: true }, { headers: noStore() });
}
