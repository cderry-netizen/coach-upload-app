import { noStore, requirePersonRequest } from "@/lib/auth";
import { getCall } from "@/lib/calls";
import { releaseCallScore, scoresFromPayload, writeCallScore } from "@/lib/scoring";
import { isUuid, optionalFeedback, parseImprovements } from "@/lib/validate";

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
    scores?: unknown;
    feedback?: unknown;
    improvements?: unknown;
    release?: unknown;
  } | null;
  const parsed = scoresFromPayload(body ?? {});
  if (parsed.invalid) {
    return Response.json({ error: "Each SPIN score must be a whole number from 1 to 10." }, { status: 400, headers: noStore() });
  }
  const feedback = optionalFeedback(body?.feedback);
  const improvements = parseImprovements(body?.improvements) ?? [];
  const release = body?.release === true;
  if (release && !feedback) {
    return Response.json({ error: "Write feedback before releasing it." }, { status: 400, headers: noStore() });
  }
  const write = {
    score: parsed.legacyScore,
    feedback,
    scores: parsed.scores,
    improvements,
    replaceScore: true,
    replaceFeedback: true,
    replaceImprovements: true,
  };
  if (release) {
    await releaseCallScore(id, write);
  } else {
    await writeCallScore(id, write);
  }
  return Response.json({ ok: true }, { headers: noStore() });
}
