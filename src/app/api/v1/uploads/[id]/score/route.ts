import { noStore } from "@/lib/auth";
import { requireApiToken } from "@/lib/apiAuth";
import { apiCall, getCall } from "@/lib/calls";
import { sql } from "@/lib/db";
import { isUuid, optionalFeedback, optionalScore } from "@/lib/validate";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireApiToken(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!isUuid(id)) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const call = await getCall(id);
  if (!call) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const body = (await request.json().catch(() => null)) as { score?: unknown; feedback?: unknown } | null;
  const score = optionalScore(body?.score);
  const feedback = optionalFeedback(body?.feedback);
  if (!score && !feedback) {
    return Response.json({ error: "Send a score, feedback, or both." }, { status: 400, headers: noStore() });
  }
  await sql(
    `update calls
        set score = coalesce($2, score),
            feedback_draft = coalesce($3, feedback_draft),
            status = case when status = 'feedback_ready' then status else 'scored' end,
            scored_at = now()
      where id = $1`,
    [id, score, feedback],
  );
  const updated = await getCall(id);
  return Response.json({ upload: updated ? apiCall(updated) : null }, { headers: noStore() });
}
