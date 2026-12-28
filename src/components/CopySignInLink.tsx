"use client";

import { useState } from "react";

export function CopySignInLink({ personId }: { personId: string }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function createLink() {
    setBusy(true);
    setError("");
    setCopied(false);
    const response = await fetch(`/api/coach/people/${personId}/setup-link`, { method: "POST" });
    const payload = (await response.json().catch(() => ({}))) as { error?: string; url?: string };
    if (!response.ok || !payload.url) {
      setError(payload.error ?? "Could not create a sign-in link.");
      setBusy(false);
      return;
    }
    setUrl(payload.url);
    try {
      await navigator.clipboard.writeText(payload.url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
    setBusy(false);
  }

  return (
    <div className="mt-3 space-y-2">
      <button
        type="button"
        onClick={createLink}
        disabled={busy}
        className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-forest ring-1 ring-line disabled:opacity-60"
      >
        {busy ? "Creating…" : "Copy sign-in link"}
      </button>
      {url ? (
        <label className="block">
          <span className="mb-1 block text-sm text-muted">{copied ? "Copied. You can also select the link below." : "Select and copy this link."}</span>
          <input
            readOnly
            value={url}
            onFocus={(event) => event.currentTarget.select()}
            className="w-full rounded-xl bg-paper px-3 py-3 text-sm ring-1 ring-line"
          />
        </label>
      ) : null}
      {error ? <p className="text-sm text-clay">{error}</p> : null}
    </div>
  );
}
