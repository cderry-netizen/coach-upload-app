import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { sql } from "./db";

const TOKEN_NAME = "api_token";
const TOKEN_ENV = "CALL_LOG_PERSONAL_TOKEN";

export type ApiAuthFailure = "missing authorization" | "token not configured" | "token mismatch";

function readRuntimeEnv(name: string): string {
  // Read through a variable so the published build cannot replace the secret with a build-time empty value.
  const env = process.env;
  const value = env[name];
  return typeof value === "string" ? value.trim() : "";
}

function published(): boolean {
  // DATABASE_URL is set on the published host even if CURSOR_APP_ID is missing from the server bundle.
  return readRuntimeEnv("CURSOR_APP_ID") !== "" || readRuntimeEnv("DATABASE_URL") !== "";
}

function envToken(): string {
  return readRuntimeEnv(TOKEN_ENV);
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
    sha256Prefix: createHash("sha256").update(token, "utf8").digest("hex").slice(0, 8),
  };
}

export type ApiAuthDiagnostic = {
  expected_len: number;
  expected_sha256_8: string;
  presented_len: number;
  presented_sha256_8: string;
};

function tokenFingerprint(token: string): { len: number; sha256_8: string } {
  if (token === "") return { len: 0, sha256_8: "" };
  const fingerprint = fingerprintOf(token);
  return { len: fingerprint.length, sha256_8: fingerprint.sha256Prefix };
}

export async function apiTokenDiagnostic(request: Request): Promise<ApiAuthDiagnostic> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  const presented = match?.[1]?.trim() ?? "";
  let expected = "";
  try {
    expected = published() ? envToken() : await getApiToken();
  } catch {
    expected = "";
  }
  const expectedPrint = tokenFingerprint(expected);
  const presentedPrint = tokenFingerprint(presented);
  return {
    expected_len: expectedPrint.len,
    expected_sha256_8: expectedPrint.sha256_8,
    presented_len: presentedPrint.len,
    presented_sha256_8: presentedPrint.sha256_8,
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
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return "token mismatch";
  return null;
}

export async function requestHasApiToken(request: Request): Promise<boolean> {
  return (await apiTokenFailure(request)) === null;
}
