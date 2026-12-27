"use client";

import { useState } from "react";

export function BeforeNextCallForm({ personId, items }: { personId: string; items: string[] }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const response = await fetch(`/api/coach/people/${personId}/before-next-call`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ items: String(data.get("items") ?? "") }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not save that list.");
      setBusy(false);
      return;
    }
    window.location.reload();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Suggestions from previous calls</span>
        <textarea
          name="items"
          defaultValue={items.join("\n")}
          rows={5}
          placeholder="One critical thing to say or change per line"
          className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line"
        />
      </label>
      {error ? <p className="text-sm text-clay">{error}</p> : null}
      <button type="submit" disabled={busy} className="min-h-11 rounded-2xl bg-forest px-4 py-3 font-semibold text-white disabled:opacity-60">
        {busy ? "Saving…" : "Save pinned list"}
      </button>
    </form>
  );
}
