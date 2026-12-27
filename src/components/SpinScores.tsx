import { formatWhen } from "@/lib/format";
import { SPIN_KEYS, hasSpinScores, type SpinScores } from "@/lib/validate";
import type { CoachingCall } from "@/lib/coaching";

const LABELS: Record<(typeof SPIN_KEYS)[number], string> = {
  situation: "Situation",
  problem: "Problem",
  implication: "Implication",
  need_payoff: "Need-payoff",
  listen: "Listen",
  adapt: "Adapt",
  overall: "Overall",
};

export function SpinScoreGrid({ scores, score }: { scores: SpinScores; score?: string | null }) {
  if (!hasSpinScores(scores) && !score) {
    return <p className="text-sm text-muted">No SPIN scores yet.</p>;
  }
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SPIN_KEYS.map((key) => (
          <div key={key} className="rounded-2xl bg-paper px-3 py-3 ring-1 ring-line">
            <dt className="text-xs text-muted">{LABELS[key]}</dt>
            <dd className="font-serif text-2xl">{scores[key] ?? "—"}</dd>
          </div>
        ))}
      </dl>
      {score && scores.overall === null ? <p className="text-sm text-muted">Score: {score}</p> : null}
    </div>
  );
}

export function SpinTrend({ calls }: { calls: CoachingCall[] }) {
  const points = [...calls]
    .filter((call) => call.scores.overall !== null)
    .reverse();
  if (points.length === 0) {
    return <p className="text-sm text-muted">A trend appears after the first scored call.</p>;
  }
  const width = 280;
  const height = 72;
  const maxX = Math.max(points.length - 1, 1);
  const path = points
    .map((call, index) => {
      const x = (index / maxX) * (width - 8) + 4;
      const y = height - 6 - (((call.scores.overall ?? 1) - 1) / 9) * (height - 12);
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="space-y-3">
      {points.length > 1 ? (
        <svg viewBox={`0 0 ${width} ${height}`} className="h-20 w-full text-forest" role="img" aria-label="Overall SPIN score trend">
          <path d={path} fill="none" stroke="currentColor" strokeWidth="2.5" />
          {points.map((call, index) => {
            const x = (index / maxX) * (width - 8) + 4;
            const y = height - 6 - (((call.scores.overall ?? 1) - 1) / 9) * (height - 12);
            return <circle key={call.id} cx={x} cy={y} r="3.5" fill="currentColor" />;
          })}
        </svg>
      ) : null}
      <div className="space-y-2">
        {calls
          .filter((call) => hasSpinScores(call.scores) || call.score)
          .map((call) => (
            <article key={call.id} className="rounded-2xl bg-paper p-3 ring-1 ring-line">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted">{formatWhen(call.createdAt)}</p>
                <p className="font-semibold">Overall {call.scores.overall ?? call.score ?? "—"}</p>
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                {SPIN_KEYS.filter((key) => key !== "overall").map((key) => (
                  <div key={key}>
                    <dt className="text-muted">{LABELS[key]}</dt>
                    <dd>{call.scores[key] ?? "—"}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
      </div>
    </div>
  );
}
