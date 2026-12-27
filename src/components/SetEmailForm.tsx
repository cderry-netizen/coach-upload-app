"use client";

import { useState } from "react";

export function SetEmailForm({ personId, email }: { personId: string; email: string | null }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const response = await fetch("/api/coach/people/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ personId, email: data.get("email") }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not save that email.");
      setBusy(false);
      return;
    }
    window.location.reload();
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
      <input
        required
        name="email"
        type="email"
        defaultValue={email ?? ""}
        maxLength={254}
        placeholder="Sign-in email"
        className="min-h-11 flex-1 rounded-xl bg-paper px-3 py-2 ring-1 ring-line"
      />
      <button type="submit" disabled={busy} className="min-h-11 rounded-xl bg-forest px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">
        {busy ? "Saving…" : "Save email"}
      </button>
      {error ? <p className="text-sm text-clay sm:basis-full">{error}</p> : null}
    </form>
  );
}
