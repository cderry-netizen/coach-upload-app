"use client";

import { useState } from "react";

export function ImprovementPinButton({
  callId,
  item,
  pinned,
}: {
  callId: string;
  item: string;
  pinned: boolean;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    setError("");
    const response = await fetch(pinned ? "/api/me/pins/unpin" : "/api/me/pins", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ callId, item }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not update that pin.");
      setBusy(false);
      return;
    }
    window.location.reload();
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={toggle}
        className="min-h-11 rounded-full bg-paper px-3 text-sm font-semibold text-forest ring-1 ring-line disabled:opacity-60"
      >
        {pinned ? "Unpin" : "Pin"}
      </button>
      {error ? <span className="text-sm text-clay">{error}</span> : null}
    </span>
  );
}
