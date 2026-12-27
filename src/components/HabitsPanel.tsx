"use client";

import Link from "next/link";
import { useState } from "react";
import { formatWhen } from "@/lib/format";
import type { HabitEntry } from "@/lib/habits";

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

export function HabitsPanel({
  entries,
  mode,
  personId,
  firstName,
  empty,
}: {
  entries: HabitEntry[];
  mode: "salesperson" | "coach";
  personId: string;
  firstName: string;
  empty: string;
}) {
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);

  function dictate(apply: (text: string) => void) {
    const speechWindow = window as SpeechWindow;
    const Speech = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Speech) {
      setError("Speech recognition is not available in this browser. Use the keyboard mic instead.");
      return;
    }
    const recognition = new Speech();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript?.trim() ?? "";
      if (spoken) apply(spoken.slice(0, 240));
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    setError("");
    setListening(true);
    recognition.start();
  }

  async function saveNew(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch("/api/me/habits", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ body: draft }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not save that habit.");
      setBusy(false);
      return;
    }
    window.location.reload();
  }

  async function saveEdit(habitId: string) {
    setBusy(true);
    setError("");
    const response = await fetch("/api/me/habits/update", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: habitId, body: editText }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not update that habit.");
      setBusy(false);
      return;
    }
    window.location.reload();
  }

  async function remove(habitId: string) {
    setBusy(true);
    setError("");
    const url = mode === "coach" ? `/api/coach/people/${personId}/habits/remove` : "/api/me/habits/delete";
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: habitId }),
    });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not remove that habit.");
      setBusy(false);
      return;
    }
    window.location.reload();
  }

  return (
    <div className="space-y-3">
      {mode === "salesperson" ? (
        <form onSubmit={saveNew} className="space-y-2 rounded-2xl bg-paper p-4 ring-1 ring-line">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Add a habit</span>
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value.slice(0, 240))}
              maxLength={240}
              rows={2}
              placeholder="Write a habit you want to keep"
              className="w-full rounded-xl bg-paper-2 px-3 py-3 ring-1 ring-line"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => dictate(setDraft)}
              className="min-h-11 rounded-full bg-paper-2 px-3 text-sm font-semibold ring-1 ring-line"
            >
              {listening ? "Listening…" : "Mic"}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-11 rounded-2xl bg-forest px-4 py-3 font-semibold text-white disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      ) : null}
      {entries.length === 0 ? <p className="text-sm text-muted">{empty}</p> : null}
      <ul className="space-y-3">
        {entries.map((entry) => (
          <li key={entry.id} className="rounded-2xl bg-paper p-4 ring-1 ring-line">
            {editingId === entry.id ? (
              <div className="space-y-2">
                <textarea
                  value={editText}
                  onChange={(event) => setEditText(event.target.value.slice(0, 240))}
                  maxLength={240}
                  rows={2}
                  className="w-full rounded-xl bg-paper-2 px-3 py-3 ring-1 ring-line"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => dictate(setEditText)}
                    className="min-h-11 rounded-full px-3 text-sm font-semibold ring-1 ring-line"
                  >
                    Mic
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => saveEdit(entry.id)}
                    className="min-h-11 rounded-2xl bg-forest px-4 py-2 font-semibold text-white disabled:opacity-60"
                  >
                    Save
                  </button>
                  <button type="button" onClick={() => setEditingId(null)} className="min-h-11 px-3 text-sm">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-base leading-6">{entry.text}</p>
            )}
            <p className="mt-2 text-sm text-muted">
              {entry.source === "self"
                ? `${mode === "coach" ? `Added by ${firstName}` : "Added by you"} · ${formatWhen(entry.at)}`
                : `From your coach · ${formatWhen(entry.at)}`}
              {entry.callHref ? (
                <>
                  {" · "}
                  <Link href={entry.callHref} className="inline-flex min-h-11 items-center text-forest underline">
                    Open call
                  </Link>
                </>
              ) : null}
            </p>
            {entry.source === "self" && editingId !== entry.id ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {mode === "salesperson" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(entry.id);
                      setEditText(entry.text);
                    }}
                    className="min-h-11 rounded-full px-3 text-sm font-semibold ring-1 ring-line"
                  >
                    Edit
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => remove(entry.id)}
                  className="min-h-11 rounded-full px-3 text-sm font-semibold ring-1 ring-line disabled:opacity-60"
                >
                  {mode === "coach" ? "Remove" : "Delete"}
                </button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {error ? <p className="text-sm text-clay">{error}</p> : null}
    </div>
  );
}
