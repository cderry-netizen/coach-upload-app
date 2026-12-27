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

const VOICE_EXTENSIONS = new Set(["webm", "mp4", "m4a", "ogg", "wav", "mp3", "aac", "mpeg", "mpga"]);

export function isAllowedVoiceNote(fileName: string, mime: string): boolean {
  const type = mime.toLowerCase().split(";")[0]?.trim() ?? "";
  if (type.startsWith("audio/")) return true;
  return VOICE_EXTENSIONS.has(fileExtension(fileName));
}

export function voiceNoteFileName(mime: string): string {
  const type = mime.toLowerCase().split(";")[0]?.trim() ?? "";
  if (type.includes("mp4") || type.includes("aac") || type.includes("m4a")) return "voice-note.m4a";
  if (type.includes("ogg")) return "voice-note.ogg";
  if (type.includes("wav")) return "voice-note.wav";
  if (type.includes("mpeg") || type.includes("mp3")) return "voice-note.mp3";
  return "voice-note.webm";
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
