"use client";

import { useState } from "react";

export function AddPersonForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const response = await fetch("/api/coach/people", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: data.get("name"),
        company: data.get("company"),
        email: data.get("email"),
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not add that person.");
      setBusy(false);
      return;
    }
    window.location.reload();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-3xl bg-paper-2 p-5 ring-1 ring-line">
      <h2 className="font-serif text-2xl">Add a salesperson</h2>
      <p className="text-sm text-muted">They can claim this name after you give them access to the app. Email is optional and only used to match their sign-in.</p>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Name</span>
        <input required name="name" maxLength={80} className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Company (optional)</span>
        <input name="company" maxLength={80} className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Email (optional)</span>
        <input name="email" type="email" maxLength={254} className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line" />
      </label>
      {error ? <p className="text-sm text-clay">{error}</p> : null}
      <button type="submit" disabled={busy} className="w-full rounded-2xl bg-forest px-4 py-3 font-semibold text-white disabled:opacity-60">
        {busy ? "Adding…" : "Add salesperson"}
      </button>
    </form>
  );
}
