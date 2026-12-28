import { randomUUID } from "node:crypto";
import type { Person } from "./auth";
import { sql } from "./db";
import { hashSecretToken, newSecretToken } from "./passwords";

export const SESSION_COOKIE = "call_log_session";
export const SESSION_DAYS = 30;

const PERSON_COLUMNS =
  "p.id, p.name, p.company, p.role, p.email, p.identity_key, p.active, p.created_at, p.password_hash";

export function readCookie(headerList: Headers, name: string): string | null {
  const raw = headerList.get("cookie");
  if (!raw) return null;
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export function sessionCookie(token: string, request: Request, maxAgeSeconds: number): string {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const secure =
    process.env.NODE_ENV === "production" ||
    forwarded === "https" ||
    new URL(request.url).protocol === "https:";
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie(request: Request): string {
  return sessionCookie("", request, 0);
}

export async function personFromSessionCookie(headerList: Headers): Promise<Person | null> {
  const token = readCookie(headerList, SESSION_COOKIE);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const rows = await sql<Person>(
    `select ${PERSON_COLUMNS}
       from sessions s
       join people p on p.id = s.person_id
      where s.token_hash = $1
        and s.expires_at > now()
        and p.active = true`,
    [hashSecretToken(token)],
  );
  return rows[0] ?? null;
}

export async function createSession(personId: string): Promise<string> {
  const token = newSecretToken();
  await sql("delete from sessions where expires_at <= now()");
  await sql(
    `insert into sessions (id, person_id, token_hash, expires_at)
     values ($1, $2, $3, now() + interval '30 days')`,
    [randomUUID(), personId, hashSecretToken(token)],
  );
  return token;
}

export async function deleteSessionCookie(headerList: Headers): Promise<void> {
  const token = readCookie(headerList, SESSION_COOKIE);
  if (!token) return;
  await sql("delete from sessions where token_hash = $1", [hashSecretToken(token)]);
}

export function publicOrigin(request: Request): string {
  const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  if (published) return "https://call-log.apps.grok.bot";
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwardedHost) return `${forwardedProto || "https"}://${forwardedHost}`;
  return new URL(request.url).origin;
}
