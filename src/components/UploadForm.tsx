"use client";

import { useState } from "react";
import { VoiceNoteRecorder } from "@/components/VoiceNoteRecorder";
import {
  NEITHER_DETAIL_DEFAULT_PLACEHOLDER,
  NEITHER_DETAIL_PLACEHOLDERS,
  NEITHER_REASON_LABELS,
  NEITHER_REASONS,
  type NeitherReason,
} from "@/lib/neither";

type Mode = "file" | "link" | "voice";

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

export function UploadForm() {
  const [mode, setMode] = useState<Mode>("file");
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [outcome, setOutcome] = useState("");
  const [nextStep, setNextStep] = useState("");
  const [neitherReason, setNeitherReason] = useState<NeitherReason | "">("");
  const [neitherDetail, setNeitherDetail] = useState("");
  const [listening, setListening] = useState<"next" | "neither" | null>(null);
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
    if (outcome === "next_step" && nextStep.trim() === "") {
      setError("Say what the next step is.");
      setBusy(false);
      return;
    }
    if (outcome === "neither" && (!neitherReason || neitherDetail.trim() === "")) {
      setError("Pick what went wrong and say what happened.");
      setBusy(false);
      return;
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

  function dictate(target: "next" | "neither") {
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
      if (!spoken) return;
      if (target === "next") setNextStep(spoken.slice(0, 200));
      else setNeitherDetail(spoken.slice(0, 300));
    };
    recognition.onerror = () => setListening(null);
    recognition.onend = () => setListening(null);
    setError("");
    setListening(target);
    recognition.start();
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
              <input
                required
                className="sr-only"
                type="radio"
                name="outcome"
                value={value}
                checked={outcome === value}
                onChange={() => setOutcome(value)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {outcome === "next_step" ? (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">What&apos;s the next step?</span>
          <span className="flex gap-2">
            <textarea
              required
              name="next_step"
              maxLength={200}
              rows={2}
              value={nextStep}
              onChange={(event) => setNextStep(event.target.value)}
              placeholder="e.g., Zoom call with Bob on Tuesday, or meet with his boss."
              className="min-h-11 w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line"
            />
            <button
              type="button"
              onClick={() => dictate("next")}
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-forest px-3 text-sm font-semibold text-white"
              aria-label="Dictate the next step"
            >
              {listening === "next" ? "Listening…" : "Mic"}
            </button>
          </span>
          <span className="mt-1 block text-xs text-muted">About 200 characters. Speak it, or use the keyboard mic.</span>
        </label>
      ) : null}
      {outcome === "neither" ? (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">What went wrong?</legend>
          <p className="rounded-2xl bg-amber px-4 py-3 text-base font-medium leading-6 text-amber-ink">
            This is how your next call gets better. An honest answer here turns this call into your next win.
          </p>
          <div className="flex flex-wrap gap-2">
            {NEITHER_REASONS.map((reason) => (
              <label
                key={reason}
                className="flex min-h-11 cursor-pointer items-center rounded-full bg-paper px-3 py-2 text-sm font-semibold ring-1 ring-line has-[:checked]:bg-forest has-[:checked]:text-white"
              >
                <input
                  required
                  className="sr-only"
                  type="radio"
                  name="neither_reason"
                  value={reason}
                  checked={neitherReason === reason}
                  onChange={() => setNeitherReason(reason)}
                />
                {NEITHER_REASON_LABELS[reason]}
              </label>
            ))}
          </div>
          <p className="text-sm text-muted">Pick the main reason, then tell Chris in a sentence what happened.</p>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">What happened?</span>
            <span className="flex gap-2">
              <textarea
                required
                name="neither_detail"
                maxLength={300}
                rows={3}
                value={neitherDetail}
                onChange={(event) => setNeitherDetail(event.target.value)}
                placeholder={neitherReason ? NEITHER_DETAIL_PLACEHOLDERS[neitherReason] : NEITHER_DETAIL_DEFAULT_PLACEHOLDER}
                className="w-full rounded-xl bg-paper px-3 py-3 ring-1 ring-line"
              />
              <button
                type="button"
                onClick={() => dictate("neither")}
                className="inline-flex min-h-11 shrink-0 items-center self-start rounded-xl bg-forest px-3 text-sm font-semibold text-white"
                aria-label="Dictate what happened"
              >
                {listening === "neither" ? "Listening…" : "Mic"}
              </button>
            </span>
          </label>
        </fieldset>
      ) : null}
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
