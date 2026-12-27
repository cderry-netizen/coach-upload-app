"use client";

import { useState } from "react";
import { SPIN_KEYS, type SpinScores } from "@/lib/validate";

const LABELS: Record<(typeof SPIN_KEYS)[number], string> = {
  situation: "Situation",
  problem: "Problem",
  implication: "Implication",
  need_payoff: "Need-payoff",
  listen: "Listen",
  adapt: "Adapt",
  overall: "Overall",
};

export function CoachFeedbackForm({
  callId,
  score,
  scores,
  feedback,
  improvements,
  released,
}: {
  callId: string;
  score: string | null;
  scores: SpinScores;
  feedback: string | null;
  improvements: string[];
  released: boolean;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(release: boolean) {
    setBusy(true);
    setError("");
    const form = document.getElementById(`feedback-${callId}`) as HTMLFormElement | null;
    if (!form) return;
    const data = new FormData(form);
    const nextScores: Record<string, string> = {};
    for (const key of SPIN_KEYS) nextScores[key] = String(data.get(key) ?? "");
    const response = await fetch(`/api/coach/calls/${callId}/feedback`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        score: data.get("overall") || data.get("score"),
        scores: nextScores,
        feedback: data.get("feedback"),
        improvements: data.get("improvements"),
        release,
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not save feedback.");
      setBusy(false);
      return;
    }
    window.location.reload();
  }

  return (
    <form id={`feedback-${callId}`} className="space-y-3" onSubmit={(event) => event.preventDefault()}>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">SPIN scores, 1 to 10</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SPIN_KEYS.map((key) => (
            <label key={key} className="block">
              <span className="mb-1 block text-xs text-muted">{LABELS[key]}</span>
              <input
                name={key}
                type="number"
                min={1}
                max={10}
                step={1}
                defaultValue={scores[key] ?? (key === "overall" && score && /^([1-9]|10)$/.test(score) ? score : "")}
                className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line"
              />
            </label>
          ))}
        </div>
      </fieldset>
      {score && !/^([1-9]|10)$/.test(score) ? (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Earlier score note</span>
          <input name="score" defaultValue={score} maxLength={40} className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line" />
        </label>
      ) : null}
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Feedback</span>
        <textarea
          name="feedback"
          defaultValue={feedback ?? ""}
          rows={8}
          maxLength={20000}
          className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Improvements</span>
        <textarea
          name="improvements"
          defaultValue={improvements.join("\n")}
          rows={4}
          placeholder="On this call you said X; instead say Y"
          className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line"
        />
      </label>
      {error ? <p className="text-sm text-clay">{error}</p> : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          disabled={busy}
          onClick={() => save(false)}
          className="rounded-2xl px-4 py-3 font-semibold ring-1 ring-line disabled:opacity-60"
        >
          Save draft
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => save(true)}
          className="rounded-2xl bg-forest px-4 py-3 font-semibold text-white disabled:opacity-60"
        >
          Approve & release
        </button>
      </div>
      {released ? <p className="text-sm text-muted">This feedback is already visible to the salesperson. Releasing again updates what they see.</p> : null}
    </form>
  );
}
