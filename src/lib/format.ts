export function outcomeLabel(outcome: string): string {
  if (outcome === "sale") return "Sale";
  if (outcome === "next_step") return "Next step";
  return "Neither";
}

export function statusLabel(status: string): string {
  if (status === "scored") return "Scored";
  if (status === "feedback_ready") return "Feedback ready";
  return "Uploaded";
}

export function uploadTypeLabel(sourceType: string): string {
  if (sourceType === "voice") return "Voice note";
  if (sourceType === "link") return "Recording link";
  if (sourceType === "import") return "Imported";
  return "File";
}

export function callHasFile(sourceType: string): boolean {
  return sourceType === "file" || sourceType === "voice" || sourceType === "import";
}

export function formatWhen(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatBytes(size: number | null): string {
  if (!size) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
