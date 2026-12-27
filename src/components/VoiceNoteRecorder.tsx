"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_FILE_BYTES } from "@/lib/limits";

const RECORDER_TYPES = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/ogg"];

function pickRecorderType(): string | undefined {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return undefined;
  }
  return RECORDER_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

function formatTimer(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function micMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
    return "Microphone access was denied. Allow the microphone for this site, or upload a file or paste a recording link instead.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No microphone was found. Upload a file or paste a recording link instead.";
  }
  return "The microphone could not start. Upload a file or paste a recording link instead.";
}

export function VoiceNoteRecorder({
  disabled,
  onChange,
}: {
  disabled?: boolean;
  onChange: (file: File | null) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const previewRef = useRef<string | null>(null);
  const bytesRef = useRef(0);

  useEffect(() => {
    return () => {
      stopTracks();
      clearTimer();
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  function clearTimer() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  function clearPreview() {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setPreviewUrl(null);
  }

  async function startRecording() {
    setMessage("");
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMessage("This browser cannot record a voice note. Upload a file or paste a recording link instead.");
      return;
    }
    clearPreview();
    onChange(null);
    setSeconds(0);
    bytesRef.current = 0;
    chunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = pickRecorderType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size === 0) return;
        chunksRef.current.push(event.data);
        bytesRef.current += event.data.size;
        if (bytesRef.current > MAX_FILE_BYTES && recorder.state === "recording") {
          recorder.stop();
          setMessage("That voice note reached the 20 MB limit and was stopped. Record a shorter note, or paste a recording link.");
        }
      };
      recorder.onstop = () => {
        clearTimer();
        stopTracks();
        setRecording(false);
        const type = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        if (blob.size === 0) {
          onChange(null);
          setMessage("Nothing was recorded. Tap Record and try again.");
          return;
        }
        if (blob.size > MAX_FILE_BYTES) {
          onChange(null);
          setMessage("That voice note is over 20 MB. Record a shorter note, or paste a recording link.");
          return;
        }
        const extension = type.includes("mp4") || type.includes("aac") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
        const file = new File([blob], `voice-note.${extension}`, { type });
        const url = URL.createObjectURL(blob);
        previewRef.current = url;
        setPreviewUrl(url);
        onChange(file);
      };
      try {
        recorder.start(250);
      } catch {
        recorder.start();
      }
      setRecording(true);
      const started = Date.now();
      timerRef.current = window.setInterval(() => {
        setSeconds(Math.floor((Date.now() - started) / 1000));
      }, 250);
    } catch (error) {
      stopTracks();
      setRecording(false);
      setMessage(micMessage(error));
    }
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (recorder && recorder.state === "recording") recorder.stop();
  }

  return (
    <div className="space-y-3 rounded-xl bg-paper p-3 ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">Talk it through</p>
        <p className="font-mono text-sm text-muted" aria-live="polite">
          {formatTimer(seconds)}
        </p>
      </div>
      <p className="text-sm text-muted">Speak what happened on the call. The microphone is requested only when you tap Record.</p>
      <div className="flex flex-wrap gap-2">
        {recording ? (
          <button
            type="button"
            disabled={disabled}
            onClick={stopRecording}
            className="min-h-11 rounded-xl bg-clay px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            Stop
          </button>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => void startRecording()}
            className="min-h-11 rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {previewUrl ? "Re-record" : "Record"}
          </button>
        )}
      </div>
      {previewUrl ? <audio className="w-full" controls src={previewUrl} preload="metadata" /> : null}
      {message ? <p className="text-sm text-clay">{message}</p> : null}
      <p className="text-xs text-muted">Up to 20 MB. Then pick the outcome and submit.</p>
    </div>
  );
}
