import { randomUUID } from "node:crypto";
import { getCall, type CallRow } from "./calls";
import { withTransaction, sql } from "./db";
import { MAX_EXTERNAL_REF_CHARS, MAX_FILE_BYTES } from "./limits";
import {
  emptySpinScores,
  optionalEmail,
  optionalFeedback,
  optionalNeitherDetail,
  optionalNextStep,
  optionalNote,
  optionalProspect,
  optionalSummary,
  parseImprovements,
  parseNeitherReason,
  parseOutcome,
  parseSpinValue,
  type SpinScores,
} from "./validate";

export type ImportCallInput = {
  personEmail: string;
  prospectName: string | null;
  callDate: string;
  outcome: "sale" | "next_step" | "neither";
  nextStep: string | null;
  neitherReason: string | null;
  neitherDetail: string | null;
  transcriptText: string;
  note: string | null;
  scores: SpinScores;
  feedback: string | null;
  improvements: string[];
  summary: string | null;
  released: boolean;
  externalRef: string;
};

export type ImportParseResult =
  | { ok: true; value: ImportCallInput }
  | { ok: false; status: 400 | 404; error: string };

const REQUIRED_SCORES = ["situation", "problem", "implication", "need_payoff"] as const;
const OPTIONAL_SCORES = ["listen", "adapt", "overall"] as const;

function parseCallDate(value: unknown): string | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function transcriptFileName(callDate: string): string {
  return `transcript-${callDate.slice(0, 10)}.txt`;
}

function parseImportScores(value: unknown): SpinScores | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const scores = emptySpinScores();
  for (const key of REQUIRED_SCORES) {
    const parsed = parseSpinValue(input[key]);
    if (typeof parsed !== "number") return null;
    scores[key] = parsed;
  }
  for (const key of OPTIONAL_SCORES) {
    if (!(key in input) || input[key] === undefined || input[key] === null || input[key] === "") {
      scores[key] = null;
      continue;
    }
    const parsed = parseSpinValue(input[key]);
    if (typeof parsed !== "number") return null;
    scores[key] = parsed;
  }
  return scores;
}

export async function parseImportCall(body: unknown): Promise<ImportParseResult> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, status: 400, error: "Send the call as JSON." };
  }
  const input = body as Record<string, unknown>;
  const personEmail = optionalEmail(input.person_email);
  if (!personEmail) {
    return { ok: false, status: 400, error: "Send the salesperson email." };
  }
  const callDate = parseCallDate(input.call_date);
  if (!callDate) {
    return { ok: false, status: 400, error: "call_date must be an ISO timestamp." };
  }
  const outcome = parseOutcome(input.outcome);
  if (!outcome) {
    return { ok: false, status: 400, error: "outcome must be sale, next_step, or neither." };
  }
  if (typeof input.transcript_text !== "string" || input.transcript_text.trim() === "") {
    return { ok: false, status: 400, error: "Send the transcript text." };
  }
  const transcriptBytes = Buffer.byteLength(input.transcript_text, "utf8");
  if (transcriptBytes > MAX_FILE_BYTES) {
    return { ok: false, status: 400, error: "That transcript is over 20 MB." };
  }
  const scores = parseImportScores(input.scores);
  if (!scores) {
    return {
      ok: false,
      status: 400,
      error: "scores must include situation, problem, implication, and need_payoff as whole numbers from 1 to 10. listen, adapt, and overall may be null.",
    };
  }
  if (typeof input.released !== "boolean") {
    return { ok: false, status: 400, error: "released must be true or false." };
  }
  const externalRef = typeof input.external_ref === "string" ? input.external_ref.trim() : "";
  if (!externalRef || externalRef.length > MAX_EXTERNAL_REF_CHARS) {
    return { ok: false, status: 400, error: "Send an external_ref of up to 200 characters." };
  }
  if (input.improvements !== undefined && parseImprovements(input.improvements) === null) {
    return { ok: false, status: 400, error: "Improvements must be a list of short notes." };
  }
  if (input.feedback !== undefined && input.feedback !== null && typeof input.feedback !== "string") {
    return { ok: false, status: 400, error: "Feedback must be text." };
  }
  if (input.summary !== undefined && input.summary !== null && typeof input.summary !== "string") {
    return { ok: false, status: 400, error: "Summary must be text." };
  }
  const neitherReason = outcome === "neither" ? parseNeitherReason(input.neither_reason) : null;
  if (outcome === "neither" && input.neither_reason !== undefined && input.neither_reason !== null && !neitherReason) {
    return { ok: false, status: 400, error: "neither_reason is not one of the saved reasons." };
  }

  const people = await sql<{ id: string }>(
    "select id from people where lower(email) = lower($1) and role = 'salesperson' and active = true",
    [personEmail],
  );
  if (!people[0]) {
    return { ok: false, status: 404, error: "Not found" };
  }

  return {
    ok: true,
    value: {
      personEmail,
      prospectName: optionalProspect(input.prospect_name),
      callDate,
      outcome,
      nextStep: outcome === "next_step" ? optionalNextStep(input.next_step) : null,
      neitherReason,
      neitherDetail: outcome === "neither" ? optionalNeitherDetail(input.neither_detail) : null,
      transcriptText: input.transcript_text,
      note: optionalNote(input.note),
      scores,
      feedback: optionalFeedback(input.feedback),
      improvements: parseImprovements(input.improvements) ?? [],
      summary: optionalSummary(input.summary),
      released: input.released,
      externalRef,
    },
  };
}

export async function findSalespersonId(email: string): Promise<string | null> {
  const people = await sql<{ id: string }>(
    "select id from people where lower(email) = lower($1) and role = 'salesperson' and active = true",
    [email],
  );
  return people[0]?.id ?? null;
}

export async function upsertImportedCall(personId: string, input: ImportCallInput): Promise<{ call: CallRow; created: boolean }> {
  const existing = await sql<{ id: string }>(
    "select id from calls where salesperson_id = $1 and external_ref = $2",
    [personId, input.externalRef],
  );
  const id = existing[0]?.id ?? randomUUID();
  const created = !existing[0];
  const bytes = Buffer.from(input.transcriptText, "utf8");
  const fileName = transcriptFileName(input.callDate);
  const scoreText = input.scores.overall === null ? null : String(input.scores.overall);
  const status = input.released ? "feedback_ready" : "scored";
  const releasedAt = input.released ? input.callDate : null;
  const improvements = JSON.stringify(input.improvements);
  const spinReleased = input.released ? JSON.stringify(input.scores) : null;

  await withTransaction(async (query) => {
    if (created) {
      await query(
        `insert into calls (
           id, salesperson_id, created_at, outcome, prospect_name, note, next_step, neither_reason, neither_detail,
           source_type, file_name, file_mime, file_size, status, score, score_released, feedback_draft, feedback_released,
           scored_at, released_at, spin_situation, spin_problem, spin_implication, spin_need_payoff, spin_listen, spin_adapt,
           spin_overall, spin_released, improvements_draft, improvements_released, summary_draft, summary_released, external_ref
         ) values (
           $1, $2, $3, $4, $5, $6, $7, $8, $9,
           'import', $10, 'text/plain', $11, $12, $13, $14, $15, $16,
           $3, $17, $18, $19, $20, $21, $22, $23,
           $24, $25::jsonb, $26::jsonb, $27::jsonb, $28, $29, $30
         )`,
        [
          id,
          personId,
          input.callDate,
          input.outcome,
          input.prospectName,
          input.note,
          input.nextStep,
          input.neitherReason,
          input.neitherDetail,
          fileName,
          bytes.length,
          status,
          scoreText,
          input.released ? scoreText : null,
          input.feedback,
          input.released ? input.feedback : null,
          releasedAt,
          input.scores.situation,
          input.scores.problem,
          input.scores.implication,
          input.scores.need_payoff,
          input.scores.listen,
          input.scores.adapt,
          input.scores.overall,
          spinReleased,
          improvements,
          input.released ? improvements : null,
          input.summary,
          input.released ? input.summary : null,
          input.externalRef,
        ],
      );
      await query("insert into call_files (call_id, bytes) values ($1, $2)", [id, bytes]);
      return;
    }

    await query(
      `update calls
          set created_at = $3,
              outcome = $4,
              prospect_name = $5,
              note = $6,
              next_step = $7,
              neither_reason = $8,
              neither_detail = $9,
              source_type = 'import',
              file_name = $10,
              file_mime = 'text/plain',
              file_size = $11,
              status = $12,
              score = $13,
              score_released = $14,
              feedback_draft = $15,
              feedback_released = $16,
              scored_at = $3,
              released_at = $17,
              spin_situation = $18,
              spin_problem = $19,
              spin_implication = $20,
              spin_need_payoff = $21,
              spin_listen = $22,
              spin_adapt = $23,
              spin_overall = $24,
              spin_released = $25::jsonb,
              improvements_draft = $26::jsonb,
              improvements_released = $27::jsonb,
              summary_draft = $28,
              summary_released = $29
        where id = $1 and salesperson_id = $2`,
      [
        id,
        personId,
        input.callDate,
        input.outcome,
        input.prospectName,
        input.note,
        input.nextStep,
        input.neitherReason,
        input.neitherDetail,
        fileName,
        bytes.length,
        status,
        scoreText,
        input.released ? scoreText : null,
        input.feedback,
        input.released ? input.feedback : null,
        releasedAt,
        input.scores.situation,
        input.scores.problem,
        input.scores.implication,
        input.scores.need_payoff,
        input.scores.listen,
        input.scores.adapt,
        input.scores.overall,
        spinReleased,
        improvements,
        input.released ? improvements : null,
        input.summary,
        input.released ? input.summary : null,
      ],
    );
    await query(
      `insert into call_files (call_id, bytes) values ($1, $2)
       on conflict (call_id) do update set bytes = excluded.bytes`,
      [id, bytes],
    );
  });

  const call = await getCall(id);
  if (!call) throw new Error("Imported call was not saved.");
  return { call, created };
}

export async function listApiPeople(): Promise<{ id: string; name: string; email: string | null }[]> {
  return sql<{ id: string; name: string; email: string | null }>(
    "select id, name, email from people where role = 'salesperson' and active = true order by name asc",
  );
}
