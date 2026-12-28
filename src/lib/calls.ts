import { sql } from "./db";
import type { Person } from "./auth";

export type CallRow = {
  id: string;
  salesperson_id: string;
  salesperson_name: string;
  salesperson_company: string | null;
  created_at: string;
  outcome: "sale" | "next_step" | "neither";
  prospect_name: string | null;
  note: string | null;
  source_type: "file" | "link" | "voice" | "import";
  external_ref: string | null;
  link_url: string | null;
  file_name: string | null;
  file_mime: string | null;
  file_size: number | null;
  status: "uploaded" | "scored" | "feedback_ready";
  score: string | null;
  score_released: string | null;
  feedback_draft: string | null;
  feedback_released: string | null;
  scored_at: string | null;
  released_at: string | null;
  spin_situation: number | null;
  spin_problem: number | null;
  spin_implication: number | null;
  spin_need_payoff: number | null;
  spin_listen: number | null;
  spin_adapt: number | null;
  spin_overall: number | null;
  spin_released: unknown;
  improvements_draft: unknown;
  improvements_released: unknown;
  summary_draft: string | null;
  summary_released: string | null;
  next_step: string | null;
  neither_reason: string | null;
  neither_detail: string | null;
};

const CALL_SELECT = `
  select c.id, c.salesperson_id, p.name as salesperson_name, p.company as salesperson_company,
         c.created_at, c.outcome, c.prospect_name, c.note, c.source_type, c.link_url,
         c.file_name, c.file_mime, c.file_size, c.status, c.score, c.score_released, c.feedback_draft,
         c.feedback_released, c.scored_at, c.released_at,
         c.spin_situation, c.spin_problem, c.spin_implication, c.spin_need_payoff,
         c.spin_listen, c.spin_adapt, c.spin_overall, c.spin_released,
         c.improvements_draft, c.improvements_released,
         c.summary_draft, c.summary_released, c.next_step,
         c.neither_reason, c.neither_detail, c.external_ref
    from calls c
    join people p on p.id = c.salesperson_id
`;

export async function listCalls(options: {
  salespersonId?: string;
  since?: string;
}): Promise<CallRow[]> {
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (options.salespersonId) {
    params.push(options.salespersonId);
    clauses.push(`c.salesperson_id = $${params.length}`);
  }
  if (options.since) {
    params.push(options.since);
    clauses.push(`c.created_at >= $${params.length}`);
  }
  const where = clauses.length ? `where ${clauses.join(" and ")}` : "";
  return sql<CallRow>(`${CALL_SELECT} ${where} order by c.created_at desc`, params);
}

export async function getCall(id: string): Promise<CallRow | null> {
  const rows = await sql<CallRow>(`${CALL_SELECT} where c.id = $1`, [id]);
  return rows[0] ?? null;
}

export function canViewCall(person: Person, call: CallRow): boolean {
  if (person.role === "coach") return true;
  return call.salesperson_id === person.id;
}

export function visibleFeedback(person: Person, call: CallRow): string | null {
  if (person.role === "coach") return call.feedback_released ?? call.feedback_draft;
  if (call.status === "feedback_ready") return call.feedback_released;
  return null;
}

export function visibleScore(person: Person, call: CallRow): string | null {
  if (person.role === "coach") return call.score;
  if (call.status === "feedback_ready") return call.score_released ?? call.score;
  return null;
}

export function publicCall(person: Person, call: CallRow) {
  return {
    id: call.id,
    salespersonId: call.salesperson_id,
    salespersonName: call.salesperson_name,
    salespersonCompany: call.salesperson_company,
    createdAt: call.created_at,
    outcome: call.outcome,
    prospectName: call.prospect_name,
    note: call.note,
    nextStep: call.next_step,
    neitherReason: call.neither_reason,
    neitherDetail: call.neither_detail,
    sourceType: call.source_type,
    uploadType: call.source_type === "voice" ? "voice note" : call.source_type === "import" ? "Imported" : call.source_type,
    linkUrl: call.link_url,
    fileName: call.file_name,
    fileMime: call.file_mime,
    fileSize: call.file_size,
    status: call.status,
    score: visibleScore(person, call),
    feedback: visibleFeedback(person, call),
    scoredAt: person.role === "coach" ? call.scored_at : call.status === "feedback_ready" ? call.scored_at : null,
    releasedAt: call.released_at,
  };
}

export function apiCall(call: CallRow) {
  return {
    id: call.id,
    salespersonId: call.salesperson_id,
    salespersonName: call.salesperson_name,
    salespersonCompany: call.salesperson_company,
    createdAt: call.created_at,
    outcome: call.outcome,
    prospectName: call.prospect_name,
    note: call.note,
    nextStep: call.next_step,
    neitherReason: call.neither_reason,
    neitherDetail: call.neither_detail,
    sourceType: call.source_type,
    uploadType: call.source_type === "voice" ? "voice note" : call.source_type === "import" ? "Imported" : call.source_type,
    linkUrl: call.link_url,
    fileName: call.file_name,
    fileMime: call.file_mime,
    fileSize: call.file_size,
    status: call.status,
    score: call.score,
    scoreReleased: call.score_released,
    feedbackDraft: call.feedback_draft,
    feedbackReleased: call.feedback_released,
    scores: {
      situation: call.spin_situation,
      problem: call.spin_problem,
      implication: call.spin_implication,
      need_payoff: call.spin_need_payoff,
      listen: call.spin_listen,
      adapt: call.spin_adapt,
      overall: call.spin_overall,
    },
    improvements: call.improvements_draft ?? call.improvements_released ?? [],
    summaryDraft: call.summary_draft,
    summaryReleased: call.summary_released,
    scoredAt: call.scored_at,
    releasedAt: call.released_at,
    externalRef: call.external_ref,
    fileDownloadPath:
      call.source_type === "file" || call.source_type === "voice" || call.source_type === "import"
        ? `/api/v1/uploads/${call.id}/file`
        : null,
  };
}

export function weekStartUtc(now = new Date()): Date {
  const day = now.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diff));
}

export async function listSalespeople(): Promise<Person[]> {
  return sql<Person>(
    "select id, name, company, role, email, identity_key, active, created_at, password_hash from people where role = 'salesperson' and active = true order by name asc",
  );
}

export async function getCoach(): Promise<Person | null> {
  const rows = await sql<Person>(
    "select id, name, company, role, email, identity_key, active, created_at, password_hash from people where role = 'coach' limit 1",
  );
  return rows[0] ?? null;
}

export async function getSalesperson(id: string): Promise<Person | null> {
  const rows = await sql<Person>(
    "select id, name, company, role, email, identity_key, active, created_at, before_next_call from people where id = $1 and role = 'salesperson' and active = true",
    [id],
  );
  return rows[0] ?? null;
}
