"use client";

import { useState } from "react";

export function CoachFeedbackForm({
  callId,
  score,
  feedback,
  released,
}: {
  callId: string;
  score: string | null;
  feedback: string | null;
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
    const response = await fetch(`/api/coach/calls/${callId}/feedback`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        score: data.get("score"),
        feedback: data.get("feedback"),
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
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Score (optional)</span>
        <input name="score" defaultValue={score ?? ""} maxLength={40} className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line" />
      </label>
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
