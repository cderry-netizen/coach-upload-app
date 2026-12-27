import {
  ALLOWED_EXTENSIONS,
  MAX_COMPANY_CHARS,
  MAX_EMAIL_CHARS,
  MAX_FEEDBACK_CHARS,
  MAX_LINK_CHARS,
  MAX_NAME_CHARS,
  MAX_NOTE_CHARS,
  MAX_PROSPECT_CHARS,
  MAX_SCORE_CHARS,
} from "./limits";

export function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  return trimmed.slice(0, max);
}

export function requiredName(value: unknown): string | null {
  const name = cleanText(value, MAX_NAME_CHARS);
  return name;
}

export function optionalCompany(value: unknown): string | null {
  return cleanText(value, MAX_COMPANY_CHARS);
}

export function optionalEmail(value: unknown): string | null {
  const email = cleanText(value, MAX_EMAIL_CHARS);
  if (!email) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email.toLowerCase();
}

export function optionalProspect(value: unknown): string | null {
  return cleanText(value, MAX_PROSPECT_CHARS);
}

export function optionalNote(value: unknown): string | null {
  return cleanText(value, MAX_NOTE_CHARS);
}

export function optionalFeedback(value: unknown): string | null {
  return cleanText(value, MAX_FEEDBACK_CHARS);
}

export function optionalScore(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value).slice(0, MAX_SCORE_CHARS);
  }
  return cleanText(value, MAX_SCORE_CHARS);
}

export function parseOutcome(value: unknown): "sale" | "next_step" | "neither" | null {
  if (value === "sale" || value === "next_step" || value === "neither") return value;
  return null;
}

export function parseHttpUrl(value: unknown): string | null {
  const raw = cleanText(value, MAX_LINK_CHARS);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function fileExtension(name: string): string {
  const parts = name.toLowerCase().split(".");
  return parts.length > 1 ? (parts.at(-1) ?? "") : "";
}

export function isAllowedUpload(fileName: string, mime: string): boolean {
  const ext = fileExtension(fileName);
  if (ALLOWED_EXTENSIONS.has(ext)) return true;
  if (mime.startsWith("audio/") || mime.startsWith("video/")) return true;
  if (mime === "text/plain" || mime === "text/vtt" || mime === "application/pdf") return true;
  if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return true;
  return false;
}

const AUDIO_MIME_ALIASES: Record<string, string> = {
  "audio/webm": "audio/webm",
  "audio/mp4": "audio/mp4",
  "audio/ogg": "audio/ogg",
  "audio/wav": "audio/wav",
  "audio/x-wav": "audio/wav",
  "audio/wave": "audio/wav",
  "audio/mpeg": "audio/mpeg",
  "audio/mp3": "audio/mpeg",
  "audio/aac": "audio/aac",
  "audio/m4a": "audio/mp4",
  "audio/x-m4a": "audio/mp4",
};

const AUDIO_MIME_BY_EXT: Record<string, string> = {
  webm: "audio/webm",
  mp4: "audio/mp4",
  m4a: "audio/mp4",
  ogg: "audio/ogg",
  wav: "audio/wav",
  mp3: "audio/mpeg",
  aac: "audio/aac",
  mpeg: "audio/mpeg",
  mpga: "audio/mpeg",
};

const SAFE_DOWNLOAD_MIMES = new Set([
  "text/plain",
  "text/vtt",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/mpeg",
  "application/octet-stream",
]);

export function normalizeMime(mime: string): string {
  return mime.toLowerCase().split(";")[0]?.trim() ?? "";
}

export function canonicalAudioMime(mime: string): string | null {
  return AUDIO_MIME_ALIASES[normalizeMime(mime)] ?? null;
}

export function canonicalVoiceMime(fileName: string, mime: string): string | null {
  const fromType = canonicalAudioMime(mime);
  if (fromType) return fromType;
  const type = normalizeMime(mime);
  if (type === "" || type === "application/octet-stream") {
    return AUDIO_MIME_BY_EXT[fileExtension(fileName)] ?? null;
  }
  return null;
}

export function voiceNoteFileName(mime: string): string {
  const type = canonicalAudioMime(mime) ?? normalizeMime(mime);
  if (type === "audio/mp4" || type === "audio/aac") return "voice-note.m4a";
  if (type === "audio/ogg") return "voice-note.ogg";
  if (type === "audio/wav") return "voice-note.wav";
  if (type === "audio/mpeg") return "voice-note.mp3";
  return "voice-note.webm";
}

export function servedCallFile(options: {
  fileName: string | null;
  fileMime: string | null;
  sourceType: string;
  allowInlineAudio: boolean;
}): { contentType: string; disposition: string } {
  const filename = (options.fileName ?? "call-file").replace(/["\r\n]/g, "_");
  const stored = normalizeMime(options.fileMime ?? "");
  const audio =
    canonicalAudioMime(options.fileMime ?? "") ??
    (stored === "" || stored === "application/octet-stream"
      ? (AUDIO_MIME_BY_EXT[fileExtension(options.fileName ?? "")] ?? null)
      : null);
  if (options.allowInlineAudio && audio && (options.sourceType === "voice" || options.sourceType === "file")) {
    return { contentType: audio, disposition: `inline; filename="${filename}"` };
  }
  const downloadType = audio ?? (SAFE_DOWNLOAD_MIMES.has(stored) ? stored : "application/octet-stream");
  return { contentType: downloadType, disposition: `attachment; filename="${filename}"` };
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
