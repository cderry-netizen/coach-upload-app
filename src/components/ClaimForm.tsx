"use client";

import { useState } from "react";

type Seat = { id: string; name: string; company: string | null; role: "coach" | "salesperson" };

export function ClaimForm({ seats, coachOpen }: { seats: Seat[]; coachOpen: boolean }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function claim(personId: string) {
    setBusy(true);
    setError("");
    const response = await fetch("/api/claim", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ personId }),
    });
    const data = (await response.json().catch(() => ({}))) as { error?: string; redirect?: string };
    if (!response.ok) {
      setError(data.error ?? "Could not claim that account.");
      setBusy(false);
      return;
    }
    window.location.href = data.redirect ?? "/";
  }

  return (
    <div className="space-y-4">
      {coachOpen ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => claim(seats.find((s) => s.role === "coach")?.id ?? "")}
          className="w-full rounded-2xl bg-forest px-4 py-4 text-left text-white disabled:opacity-60"
        >
          <span className="block text-lg font-semibold">I am the coach</span>
          <span className="block text-sm text-white/80">Claim the coach account for Chris Derry.</span>
        </button>
      ) : null}
      <div className="space-y-2">
        {seats
          .filter((seat) => seat.role === "salesperson")
          .map((seat) => (
            <button
              key={seat.id}
              type="button"
              disabled={busy}
              onClick={() => claim(seat.id)}
              className="w-full rounded-2xl bg-paper-2 px-4 py-4 text-left ring-1 ring-line disabled:opacity-60"
            >
              <span className="block font-semibold">{seat.name}</span>
              <span className="block text-sm text-muted">{seat.company ?? "Salesperson"}</span>
            </button>
          ))}
      </div>
      {error ? <p className="text-sm text-clay">{error}</p> : null}
    </div>
  );
}
