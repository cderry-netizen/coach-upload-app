import type { Person } from "./auth";
import type { CallRow } from "./calls";
import {
  asSpinScores,
  asStringList,
  emptySpinScores,
  hasSpinScores,
  spinFromRow,
  type SpinScores,
} from "./validate";

export type CoachingCall = {
  id: string;
  createdAt: string;
  outcome: CallRow["outcome"];
  status: CallRow["status"];
  prospectName: string | null;
  released: boolean;
  score: string | null;
  scores: SpinScores;
  feedback: string | null;
  improvements: string[];
};

export function draftScores(call: CallRow): SpinScores {
  const scores = spinFromRow(call);
  if (scores.overall === null && call.score && /^([1-9]|10)$/.test(call.score.trim())) {
    scores.overall = Number(call.score.trim());
  }
  return scores;
}

export function releasedScores(call: CallRow): SpinScores {
  const stored = asSpinScores(call.spin_released);
  if (hasSpinScores(stored)) return stored;
  const scores = emptySpinScores();
  const released = call.score_released ?? (call.status === "feedback_ready" ? call.score : null);
  if (released && /^([1-9]|10)$/.test(released.trim())) scores.overall = Number(released.trim());
  return scores;
}

export function coachCallView(call: CallRow): CoachingCall {
  return {
    id: call.id,
    createdAt: call.created_at,
    outcome: call.outcome,
    status: call.status,
    prospectName: call.prospect_name,
    released: call.status === "feedback_ready",
    score: call.score,
    scores: draftScores(call),
    feedback: call.feedback_draft ?? call.feedback_released,
    improvements: asStringList(call.improvements_draft ?? call.improvements_released),
  };
}

export function releasedCoachCallView(call: CallRow): CoachingCall | null {
  if (call.status !== "feedback_ready" && !call.feedback_released) return null;
  return {
    id: call.id,
    createdAt: call.created_at,
    outcome: call.outcome,
    status: call.status,
    prospectName: call.prospect_name,
    released: true,
    score: call.score_released ?? call.score,
    scores: releasedScores(call),
    feedback: call.feedback_released,
    improvements: asStringList(call.improvements_released),
  };
}

export function salespersonCallView(call: CallRow): CoachingCall | null {
  if (call.status !== "feedback_ready") return null;
  return {
    id: call.id,
    createdAt: call.created_at,
    outcome: call.outcome,
    status: call.status,
    prospectName: call.prospect_name,
    released: true,
    score: call.score_released ?? call.score,
    scores: releasedScores(call),
    feedback: call.feedback_released,
    improvements: asStringList(call.improvements_released),
  };
}

export function pinnedList(person: Person): string[] {
  return asStringList(person.before_next_call);
}

export function scoredTrend(calls: CoachingCall[]): CoachingCall[] {
  return calls.filter((call) => hasSpinScores(call.scores) || Boolean(call.score));
}

export function latestScores(calls: CoachingCall[]): SpinScores {
  const scored = scoredTrend(calls);
  return scored[0]?.scores ?? emptySpinScores();
}

export const AVERAGE_KEYS = ["situation", "problem", "implication", "need_payoff", "listen", "adapt"] as const;
export const AVERAGE_WINDOWS = [1, 3, 7, 10] as const;

export type AverageKey = (typeof AVERAGE_KEYS)[number];

export type AverageCall = {
  id: string;
  createdAt: string;
  prospectName: string | null;
  outcome: CallRow["outcome"];
  nextStep: string | null;
  neitherReason: string | null;
  neitherDetail: string | null;
  summary: string;
  href: string;
  scores: SpinScores;
  unreleased: Record<AverageKey, boolean>;
  callUnreleased: boolean;
};

export type AverageCell = {
  text: string;
  unreleased: boolean;
};

function emptyUnreleased(): Record<AverageKey, boolean> {
  return {
    situation: false,
    problem: false,
    implication: false,
    need_payoff: false,
    listen: false,
    adapt: false,
  };
}

export function callSummary(summary: string | null, note: string | null, feedback: string | null): string {
  const direct = summary?.trim();
  if (direct) return direct;
  const fromNote = note?.trim();
  if (fromNote) return fromNote;
  const lines = (feedback ?? "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4);
  return lines.join(" ") || "No summary yet.";
}

export function coachAverageCalls(calls: CallRow[]): AverageCall[] {
  return calls.map((call) => {
    const scores = draftScores(call);
    const released = releasedScores(call);
    const unreleased = emptyUnreleased();
    for (const key of AVERAGE_KEYS) {
      unreleased[key] = scores[key] !== null && (call.status !== "feedback_ready" || scores[key] !== released[key]);
    }
    return {
      id: call.id,
      createdAt: call.created_at,
      prospectName: call.prospect_name,
      outcome: call.outcome,
      nextStep: call.next_step,
      neitherReason: call.neither_reason,
      neitherDetail: call.neither_detail,
      summary: callSummary(call.summary_draft ?? call.summary_released, call.note, call.feedback_draft ?? call.feedback_released),
      href: `/coach/calls/${call.id}`,
      scores,
      unreleased,
      callUnreleased: call.status !== "feedback_ready" || AVERAGE_KEYS.some((key) => unreleased[key]),
    };
  });
}

export function releasedAverageCalls(calls: CallRow[]): AverageCall[] {
  return calls
    .filter((call) => call.status === "feedback_ready")
    .map((call) => ({
      id: call.id,
      createdAt: call.created_at,
      prospectName: call.prospect_name,
      outcome: call.outcome,
      nextStep: call.next_step,
      neitherReason: call.neither_reason,
      neitherDetail: call.neither_detail,
      summary: callSummary(call.summary_released, call.note, call.feedback_released),
      href: `/me/calls/${call.id}`,
      scores: releasedScores(call),
      unreleased: emptyUnreleased(),
      callUnreleased: false,
    }));
}

export function windowCalls(calls: AverageCall[], window: number): AverageCall[] {
  return calls.filter((call) => AVERAGE_KEYS.some((key) => call.scores[key] !== null)).slice(0, window);
}

export function categoryWindow(calls: AverageCall[], key: AverageKey, window: number): AverageCell {
  const scored = calls.filter((call) => call.scores[key] !== null).slice(0, window);
  if (scored.length === 0) return { text: "—", unreleased: false };
  const unreleased = scored.some((call) => call.unreleased[key]);
  if (window === 1) return { text: String(scored[0].scores[key]), unreleased };
  const total = scored.reduce((sum, call) => sum + (call.scores[key] ?? 0), 0);
  const average = (total / scored.length).toFixed(1);
  const text = scored.length < window ? `${average} (${scored.length} call${scored.length === 1 ? "" : "s"})` : average;
  return { text, unreleased };
}
