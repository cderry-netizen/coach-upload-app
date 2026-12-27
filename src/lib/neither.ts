export const NEITHER_REASONS = [
  "no_pain_found",
  "price",
  "timing",
  "no_decision_maker",
  "competitor",
  "other",
] as const;

export type NeitherReason = (typeof NEITHER_REASONS)[number];

export const NEITHER_REASON_LABELS: Record<NeitherReason, string> = {
  no_pain_found: "No pain found",
  price: "Price",
  timing: "Timing",
  no_decision_maker: "No decision maker",
  competitor: "Competitor",
  other: "Other",
};

export const NEITHER_DETAIL_PLACEHOLDERS: Record<NeitherReason, string> = {
  no_pain_found: "e.g., He said their current vendor is fine and I couldn't find a problem.",
  price: "e.g., She liked it but said $X/month was more than she budgeted.",
  timing: "e.g., He said call back after their busy season in March.",
  no_decision_maker: "e.g., She has to run it by her boss, and I didn't get a meeting with him.",
  competitor: "e.g., They just signed a one-year deal with another company.",
  other: "e.g., Describe what happened on the call in one sentence.",
};

export const NEITHER_DETAIL_DEFAULT_PLACEHOLDER = "Describe what happened on the call in one sentence.";

export function neitherReasonLabel(reason: string | null | undefined): string | null {
  if (!reason) return null;
  return NEITHER_REASON_LABELS[reason as NeitherReason] ?? null;
}

export function needsCoaching(outcome: string, status: string): boolean {
  return outcome === "neither" && status !== "feedback_ready";
}
