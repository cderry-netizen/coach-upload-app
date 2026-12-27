import { sql } from "./db";
import type { CallRow } from "./calls";
import {
  asSpinScores,
  emptySpinScores,
  hasSpinScores,
  parseSpinScores,
  spinFromRow,
  type SpinScores,
} from "./validate";

export type ScoreWrite = {
  score?: string | null;
  feedback?: string | null;
  scores?: Partial<SpinScores> | null;
  improvements?: string[] | null;
  summary?: string | null;
  replaceScore?: boolean;
  replaceFeedback?: boolean;
  replaceImprovements?: boolean;
};

function overallFromLegacy(score: string | null | undefined): number | null {
  if (!score) return null;
  const trimmed = score.trim();
  return /^([1-9]|10)$/.test(trimmed) ? Number(trimmed) : null;
}

export function scoresFromPayload(body: {
  score?: unknown;
  scores?: unknown;
}): { scores: Partial<SpinScores> | null; invalid: boolean; legacyScore: string | null } {
  const parsed = parseSpinScores(body.scores);
  if (parsed?.invalid) return { scores: null, invalid: true, legacyScore: null };
  const legacyScore =
    typeof body.score === "number" && Number.isFinite(body.score)
      ? String(body.score)
      : typeof body.score === "string"
        ? body.score.trim() || null
        : null;
  const scores = parsed?.scores ?? null;
  if (scores && scores.overall == null) {
    const fromLegacy = overallFromLegacy(legacyScore);
    if (fromLegacy !== null) scores.overall = fromLegacy;
  }
  return { scores, invalid: false, legacyScore };
}

export async function writeCallScore(id: string, write: ScoreWrite): Promise<void> {
  const scores = write.scores ?? null;
  const overall = scores?.overall ?? overallFromLegacy(write.score ?? null);
  const scoreText =
    write.score !== undefined && write.score !== null
      ? write.score
      : overall !== null
        ? String(overall)
        : write.score;

  await sql(
    `update calls
        set score = case when $2::boolean then $3 else coalesce($3, score) end,
            feedback_draft = case when $4::boolean then $5 else coalesce($5, feedback_draft) end,
            spin_situation = case when $6::boolean then $7 else coalesce($7, spin_situation) end,
            spin_problem = case when $8::boolean then $9 else coalesce($9, spin_problem) end,
            spin_implication = case when $10::boolean then $11 else coalesce($11, spin_implication) end,
            spin_need_payoff = case when $12::boolean then $13 else coalesce($13, spin_need_payoff) end,
            spin_listen = case when $14::boolean then $15 else coalesce($15, spin_listen) end,
            spin_adapt = case when $16::boolean then $17 else coalesce($17, spin_adapt) end,
            spin_overall = case when $18::boolean then $19 else coalesce($19, spin_overall) end,
            improvements_draft = case when $20::boolean then $21::jsonb else coalesce($21::jsonb, improvements_draft) end,
            summary_draft = case when $22::boolean then $23 else coalesce($23, summary_draft) end,
            status = case when status = 'feedback_ready' then status else 'scored' end,
            scored_at = now()
      where id = $1`,
    [
      id,
      write.replaceScore === true,
      scoreText ?? null,
      write.replaceFeedback === true,
      write.feedback ?? null,
      scores !== null && "situation" in scores,
      scores?.situation ?? null,
      scores !== null && "problem" in scores,
      scores?.problem ?? null,
      scores !== null && "implication" in scores,
      scores?.implication ?? null,
      scores !== null && "need_payoff" in scores,
      scores?.need_payoff ?? null,
      scores !== null && "listen" in scores,
      scores?.listen ?? null,
      scores !== null && "adapt" in scores,
      scores?.adapt ?? null,
      (scores !== null && "overall" in scores) || overall !== null,
      scores?.overall ?? overall,
      write.replaceImprovements === true || write.improvements !== undefined,
      write.improvements === undefined || write.improvements === null ? null : JSON.stringify(write.improvements),
      write.summary !== undefined,
      write.summary ?? null,
    ],
  );
}

export async function fillImportedReleasedScores(
  call: CallRow,
  scores: Partial<SpinScores>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const next = {
    listen: call.spin_listen,
    adapt: call.spin_adapt,
    overall: call.spin_overall,
  };
  let filled = false;
  for (const key of ["listen", "adapt", "overall"] as const) {
    if (!(key in scores) || scores[key] === undefined) continue;
    const value = scores[key] ?? null;
    if (value === null) continue;
    if (next[key] !== null && next[key] !== value) {
      return { ok: false, error: "That score is already set." };
    }
    if (next[key] === null) {
      next[key] = value;
      filled = true;
    }
  }
  if (!filled) {
    return { ok: false, error: "Send a missing listen, adapt, or overall score." };
  }

  const released = hasSpinScores(asSpinScores(call.spin_released)) ? asSpinScores(call.spin_released) : spinFromRow(call);
  released.listen = next.listen;
  released.adapt = next.adapt;
  released.overall = next.overall;
  const scoreText = next.overall === null ? call.score : String(next.overall);
  const scoreReleased = next.overall === null ? call.score_released : String(next.overall);

  await sql(
    `update calls
        set spin_listen = $2,
            spin_adapt = $3,
            spin_overall = $4,
            spin_released = $5::jsonb,
            score = $6,
            score_released = $7
      where id = $1 and source_type = 'import' and status = 'feedback_ready'`,
    [call.id, next.listen, next.adapt, next.overall, JSON.stringify(released), scoreText, scoreReleased],
  );
  return { ok: true };
}

export async function releaseCallScore(id: string, write: ScoreWrite): Promise<void> {
  await writeCallScore(id, { ...write, replaceScore: true, replaceFeedback: true, replaceImprovements: write.improvements !== undefined });
  const rows = await sql<{
    score: string | null;
    spin_situation: number | null;
    spin_problem: number | null;
    spin_implication: number | null;
    spin_need_payoff: number | null;
    spin_listen: number | null;
    spin_adapt: number | null;
    spin_overall: number | null;
    improvements_draft: unknown;
    feedback_draft: string | null;
  }>(
    `select score, spin_situation, spin_problem, spin_implication, spin_need_payoff,
            spin_listen, spin_adapt, spin_overall, improvements_draft, feedback_draft
       from calls where id = $1`,
    [id],
  );
  const row = rows[0];
  if (!row) return;
  const scores: SpinScores = {
    ...emptySpinScores(),
    situation: row.spin_situation,
    problem: row.spin_problem,
    implication: row.spin_implication,
    need_payoff: row.spin_need_payoff,
    listen: row.spin_listen,
    adapt: row.spin_adapt,
    overall: row.spin_overall,
  };
  await sql(
    `update calls
        set feedback_released = feedback_draft,
            score_released = score,
            spin_released = $2::jsonb,
            improvements_released = coalesce(improvements_draft, '[]'::jsonb),
            summary_released = summary_draft,
            status = 'feedback_ready',
            released_at = now()
      where id = $1`,
    [id, JSON.stringify(hasSpinScores(scores) ? scores : emptySpinScores())],
  );
}
