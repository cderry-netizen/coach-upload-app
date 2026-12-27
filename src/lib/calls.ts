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
  source_type: "file" | "link" | "voice";
  link_url: string | null;
  file_name: string | null;
  file_mime: string | null;
  file_size: number | null;
  status: "uploaded" | "scored" | "feedback_ready";
  score: string | null;
  feedback_draft: string | null;
  feedback_released: string | null;
  scored_at: string | null;
  released_at: string | null;
};

const CALL_SELECT = `
  select c.id, c.salesperson_id, p.name as salesperson_name, p.company as salesperson_company,
         c.created_at, c.outcome, c.prospect_name, c.note, c.source_type, c.link_url,
         c.file_name, c.file_mime, c.file_size, c.status, c.score, c.feedback_draft,
         c.feedback_released, c.scored_at, c.released_at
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
  if (call.status === "feedback_ready") return call.score;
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
    sourceType: call.source_type,
    uploadType: call.source_type === "voice" ? "voice note" : call.source_type,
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
    sourceType: call.source_type,
    uploadType: call.source_type === "voice" ? "voice note" : call.source_type,
    linkUrl: call.link_url,
    fileName: call.file_name,
    fileMime: call.file_mime,
    fileSize: call.file_size,
    status: call.status,
    score: call.score,
    feedbackDraft: call.feedback_draft,
    feedbackReleased: call.feedback_released,
    scoredAt: call.scored_at,
    releasedAt: call.released_at,
    fileDownloadPath:
      call.source_type === "file" || call.source_type === "voice" ? `/api/v1/uploads/${call.id}/file` : null,
  };
}

export function weekStartUtc(now = new Date()): Date {
  const day = now.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diff));
}

export async function listSalespeople(): Promise<Person[]> {
  return sql<Person>(
    "select id, name, company, role, email, identity_key, active, created_at from people where role = 'salesperson' and active = true order by name asc",
  );
}

export async function getCoach(): Promise<Person | null> {
  const rows = await sql<Person>(
    "select id, name, company, role, email, identity_key, active, created_at from people where role = 'coach' limit 1",
  );
  return rows[0] ?? null;
}
