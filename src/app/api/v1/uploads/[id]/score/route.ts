import { noStore } from "@/lib/auth";
import { requireApiToken } from "@/lib/apiAuth";
import { apiCall, getCall } from "@/lib/calls";
import { fillImportedReleasedScores, writeCallScore, scoresFromPayload } from "@/lib/scoring";
import { isUuid, optionalFeedback, optionalSummary, parseImprovements } from "@/lib/validate";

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
  const body = (await request.json().catch(() => null)) as {
    score?: unknown;
    scores?: unknown;
    feedback?: unknown;
    improvements?: unknown;
    summary?: unknown;
  } | null;
  const parsed = scoresFromPayload(body ?? {});
  if (parsed.invalid) {
    return Response.json({ error: "Each SPIN score must be a whole number from 1 to 10." }, { status: 400, headers: noStore() });
  }
  const feedback = optionalFeedback(body?.feedback);
  const improvements = parseImprovements(body?.improvements);
  if (body?.improvements !== undefined && improvements === null) {
    return Response.json({ error: "Improvements must be a list of short notes." }, { status: 400, headers: noStore() });
  }
  if (body?.summary !== undefined && body.summary !== null && typeof body.summary !== "string") {
    return Response.json({ error: "Summary must be text." }, { status: 400, headers: noStore() });
  }
  const summary = optionalSummary(body?.summary);
  if (call.source_type === "import" && call.status === "feedback_ready") {
    const fillScores = { ...(parsed.scores ?? {}) };
    if (fillScores.overall == null && parsed.legacyScore && /^([1-9]|10)$/.test(parsed.legacyScore)) {
      fillScores.overall = Number(parsed.legacyScore);
    }
    const filled = await fillImportedReleasedScores(call, fillScores);
    if (!filled.ok) {
      return Response.json({ error: filled.error }, { status: 400, headers: noStore() });
    }
    const updated = await getCall(id);
    return Response.json({ upload: updated ? apiCall(updated) : null }, { headers: noStore() });
  }
  const hasScores = Boolean(parsed.legacyScore) || Boolean(parsed.scores && Object.keys(parsed.scores).length > 0);
  if (!hasScores && !feedback && !(improvements && improvements.length > 0) && !summary) {
    return Response.json({ error: "Send a score, feedback, or both." }, { status: 400, headers: noStore() });
  }
  await writeCallScore(id, {
    score: parsed.legacyScore,
    feedback,
    scores: parsed.scores,
    improvements: improvements ?? undefined,
    summary: body?.summary === undefined ? undefined : summary,
  });
  const updated = await getCall(id);
  return Response.json({ upload: updated ? apiCall(updated) : null }, { headers: noStore() });
}
