"use client";

import { useState } from "react";
import { VoiceNoteRecorder } from "@/components/VoiceNoteRecorder";

type Mode = "file" | "link" | "voice";

export function UploadForm() {
  const [mode, setMode] = useState<Mode>("file");
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function chooseMode(next: Mode) {
    setMode(next);
    setError("");
    if (next !== "voice") setVoiceFile(null);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    data.set("mode", mode);
    if (mode === "voice") {
      if (!voiceFile) {
        setError("Record a voice note before submitting.");
        setBusy(false);
        return;
      }
      data.set("file", voiceFile, voiceFile.name);
    }
    const response = await fetch("/api/calls", { method: "POST", body: data });
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(payload.error ?? "Could not save this call.");
      setBusy(false);
      return;
    }
    window.location.reload();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-3xl bg-paper-2 p-4 ring-1 ring-line sm:p-6">
      <div>
        <h2 className="font-serif text-2xl">Upload a call</h2>
        <p className="mt-1 text-sm text-muted">
          Takes under a minute. Add a file, paste a recording link, or talk it through, then pick the outcome and submit.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {(
          [
            ["file", "File"],
            ["link", "Recording link"],
            ["voice", "Talk it through"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => chooseMode(value)}
            className={`min-h-11 rounded-xl px-3 py-3 text-sm font-semibold ${mode === value ? "bg-forest text-white" : "bg-paper ring-1 ring-line"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === "file" ? (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Recording or transcript</span>
          <input
            required
            name="file"
            type="file"
            accept="audio/*,video/*,.txt,.docx,.pdf,.vtt,.mp3,.m4a,.wav,.mp4,.mov,.webm"
            className="block w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line file:mr-3 file:rounded-lg file:border-0 file:bg-forest file:px-3 file:py-2 file:text-white"
          />
          <span className="mt-1 block text-xs text-muted">Audio, video, txt, docx, pdf, or vtt. Up to 20 MB. Larger recordings: paste a link.</span>
        </label>
      ) : null}
      {mode === "link" ? (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Fathom, Zoom, or other recording link</span>
          <input
            required
            name="link"
            type="url"
            inputMode="url"
            placeholder="https://"
            className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line"
          />
        </label>
      ) : null}
      {mode === "voice" ? <VoiceNoteRecorder disabled={busy} onChange={setVoiceFile} /> : null}
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Outcome</legend>
        <div className="grid grid-cols-3 gap-2">
          {[
            ["sale", "Sale"],
            ["next_step", "Next step"],
            ["neither", "Neither"],
          ].map(([value, label]) => (
            <label key={value} className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-paper px-2 py-3 text-sm font-semibold ring-1 ring-line has-[:checked]:bg-forest has-[:checked]:text-white">
              <input required className="sr-only" type="radio" name="outcome" value={value} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Prospect or company (optional)</span>
        <input name="prospect" maxLength={120} className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Short note (optional)</span>
        <textarea name="note" maxLength={500} rows={3} className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line" />
      </label>
      {error ? <p className="text-sm text-clay">{error}</p> : null}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-2xl bg-forest px-4 py-3.5 text-base font-semibold text-white disabled:opacity-60"
      >
        {busy ? "Saving…" : "Submit call"}
      </button>
    </form>
  );
}
