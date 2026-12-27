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
