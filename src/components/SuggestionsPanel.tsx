"use client";

import { useState } from "react";
import type { SuggestionItem } from "@/lib/pins";

export function SuggestionsPanel({
  items,
  mode,
  personId,
  empty = "Your coach will add suggestions after your first released call.",
  showHeading = true,
}: {
  items: SuggestionItem[];
  mode: "salesperson" | "coach";
  personId: string;
  empty?: string;
  showHeading?: boolean;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  async function pin(callId: string, item: string) {
    setBusy(`${callId}:${item}`);
    setError("");
    const response = await fetch("/api/me/pins", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ callId, item }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not pin that suggestion.");
      setBusy("");
      return;
    }
    window.location.reload();
  }

  async function unpin(callId: string, item: string) {
    setBusy(`${callId}:${item}`);
    setError("");
    const response = await fetch("/api/me/pins/unpin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ callId, item }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not unpin that suggestion.");
      setBusy("");
      return;
    }
    window.location.reload();
  }

  async function remove(pinId: string) {
    setBusy(pinId);
    setError("");
    const response = await fetch(`/api/coach/people/${personId}/pins/remove`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pinId }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not remove that pin.");
      setBusy("");
      return;
    }
    window.location.reload();
  }

  const coachItems = items.filter((item) => item.source === "coach");
  const pinItems = items.filter((item) => item.source === "pin");
  const latestItems = items.filter((item) => item.source === "latest");

  return (
    <section className="rounded-3xl bg-forest p-5 text-white">
      {showHeading ? <h2 className="font-serif text-2xl">Suggestions from previous calls</h2> : null}
      {items.length === 0 ? <p className="mt-3 text-base leading-6 text-white/90">{empty}</p> : null}
      {coachItems.length > 0 ? (
        <div className="mt-4">
          <p className="text-sm font-semibold text-white/80">From Chris</p>
          <ol className="mt-2 list-decimal space-y-2 pl-5">
            {coachItems.map((item) => (
              <li key={`coach:${item.text}`} className="text-base leading-6">
                {item.text}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
      {pinItems.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {pinItems.map((item) => (
            <li key={item.pinId ?? item.text} className="flex flex-wrap items-start justify-between gap-3">
              <span className="text-base leading-6">{item.text}</span>
              {mode === "salesperson" && item.callId ? (
                <button
                  type="button"
                  disabled={busy !== ""}
                  onClick={() => unpin(item.callId!, item.text)}
                  className="min-h-11 rounded-full bg-white/15 px-3 text-sm font-semibold disabled:opacity-60"
                >
                  Unpin
                </button>
              ) : null}
              {mode === "coach" && item.pinId ? (
                <button
                  type="button"
                  disabled={busy !== ""}
                  onClick={() => remove(item.pinId!)}
                  className="min-h-11 rounded-full bg-white/15 px-3 text-sm font-semibold disabled:opacity-60"
                >
                  Remove
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {latestItems.length > 0 ? (
        <div className="mt-4">
          <p className="text-sm font-semibold text-white/80">From your latest call</p>
          <ul className="mt-2 space-y-3">
            {latestItems.map((item) => (
              <li key={`latest:${item.text}`} className="flex flex-wrap items-start justify-between gap-3">
                <span className="text-base leading-6">{item.text}</span>
                {mode === "salesperson" && item.callId ? (
                  <button
                    type="button"
                    disabled={busy !== ""}
                    onClick={() => pin(item.callId!, item.text)}
                    className="min-h-11 rounded-full bg-white px-3 text-sm font-semibold text-forest disabled:opacity-60"
                  >
                    Pin
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {error ? <p className="mt-3 text-sm text-white">{error}</p> : null}
    </section>
  );
}
