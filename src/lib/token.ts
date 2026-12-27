import { timingSafeEqual } from "node:crypto";
import { randomBytes } from "node:crypto";
import { sql } from "./db";

const TOKEN_NAME = "api_token";

function published(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

export async function getApiToken(): Promise<string> {
  const fromEnv = process.env.CALL_LOG_API_TOKEN?.trim() ?? "";
  if (fromEnv !== "") return fromEnv;
  if (published()) {
    throw new Error("CALL_LOG_API_TOKEN is not set");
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

export async function requestHasApiToken(request: Request): Promise<boolean> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return false;
  let expected: string;
  try {
    expected = await getApiToken();
  } catch {
    return false;
  }
  const provided = match[1].trim();
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
