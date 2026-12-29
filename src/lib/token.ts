import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { sql } from "./db";

const TOKEN_NAME = "api_token";
const TOKEN_ENV = "CALL_LOG_PERSONAL_TOKEN";
const TOKEN_ENV_FALLBACKS = ["CALL_LOG_BOT_TOKEN", "CALL_LOG_API_TOKEN"] as const;

export type ApiAuthFailure = "missing authorization" | "token not configured" | "token mismatch";

function published(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

function envToken(): string {
  // Bracket lookup so the published build reads the runtime secret instead of a build-time empty value.
  const current = process.env[TOKEN_ENV]?.trim() ?? "";
  if (current !== "") return current;
  // Keep the earlier names working only until the personal secret is set.
  for (const name of TOKEN_ENV_FALLBACKS) {
    const fallback = process.env[name]?.trim() ?? "";
    if (fallback !== "") return fallback;
  }
  return "";
}

export async function getApiToken(): Promise<string> {
  const fromEnv = envToken();
  if (fromEnv !== "") return fromEnv;
  if (published()) {
    throw new Error("CALL_LOG_PERSONAL_TOKEN is not set");
  }
  // Local development only. The published app reads the token from the environment.
  const existing = await sql<{ value: string }>("select value from app_secrets where name = $1", [TOKEN_NAME]);
  if (existing[0]?.value) return existing[0].value;
  const generated = `cl_${randomBytes(32).toString("hex")}`;
  await sql(
    "insert into app_secrets (name, value) values ($1, $2) on conflict (name) do nothing",
    [TOKEN_NAME, generated],
  );
  const stored = await sql<{ value: string }>("select value from app_secrets where name = $1", [TOKEN_NAME]);
  return stored[0]?.value ?? generated;
}

function fingerprintOf(token: string): { configured: boolean; length: number; sha256Prefix: string } {
  return {
    configured: true,
    length: token.length,
    sha256Prefix: createHash("sha256").update(token).digest("hex").slice(0, 8),
  };
}

export async function apiTokenFingerprint(): Promise<{
  configured: boolean;
  length: number;
  sha256Prefix: string;
}> {
  // Published apps report only the trimmed runtime env value. Never return the token itself.
  if (published()) {
    const token = envToken();
    if (token === "") return { configured: false, length: 0, sha256Prefix: "" };
    return fingerprintOf(token);
  }
  try {
    return fingerprintOf(await getApiToken());
  } catch {
    return { configured: false, length: 0, sha256Prefix: "" };
  }
}

export async function apiTokenFailure(request: Request): Promise<ApiAuthFailure | null> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return "missing authorization";
  let expected: string;
  try {
    expected = await getApiToken();
  } catch {
    return "token not configured";
  }
  if (published() && envToken() === "") return "token not configured";
  const provided = match[1].trim();
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return "token mismatch";
  return null;
}

export async function requestHasApiToken(request: Request): Promise<boolean> {
  return (await apiTokenFailure(request)) === null;
}
