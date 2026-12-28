import { headers } from "next/headers";
import { getIdentity, type PersonIdentity } from "../../cursor/identity";
import { sql } from "./db";
import { personFromSessionCookie } from "./sessions";

export type Person = {
  id: string;
  name: string;
  company: string | null;
  role: "coach" | "salesperson";
  email: string | null;
  identity_key: string | null;
  active: boolean;
  created_at: string;
  before_next_call?: unknown;
  password_hash?: string | null;
};

export type Viewer =
  | { state: "signed_out" }
  | { state: "not_person" }
  | { state: "unclaimed"; identity: PersonIdentity; identityKey: string }
  | { state: "ready"; identity: PersonIdentity | null; identityKey: string | null; person: Person };

export function identityKey(identity: PersonIdentity): string {
  return `${identity.stage}:${identity.sub}`;
}

// The Grok account that published Call Log. Only this account can take the coach seat.
const OWNER_USER_ID = 163480991;

const PERSON_SELECT =
  "select id, name, company, role, email, identity_key, active, created_at, password_hash from people";

export function isAppOwner(identity: PersonIdentity): boolean {
  const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  if (!published) return true;
  return identity.userId === OWNER_USER_ID;
}

async function claimCoachSeat(identity: PersonIdentity, key: string): Promise<Person | null> {
  if (!isAppOwner(identity)) return null;
  await sql(
    "update people set identity_key = $1 where role = 'coach' and identity_key is null and active = true",
    [key],
  );
  const rows = await sql<Person>(`${PERSON_SELECT} where identity_key = $1 and active = true`, [key]);
  return rows[0] ?? null;
}

async function viewerFromGrokIdentity(headerList: Headers): Promise<Viewer> {
  const identity = await getIdentity(headerList);
  if (!identity.verified) return { state: "signed_out" };
  if (identity.kind !== "person") return { state: "not_person" };
  const key = identityKey(identity);
  const claimed = await sql<Person>(`${PERSON_SELECT} where identity_key = $1 and active = true`, [key]);
  if (claimed[0]) {
    return { state: "ready", identity, identityKey: key, person: claimed[0] };
  }
  const coach = await claimCoachSeat(identity, key);
  if (coach?.role === "coach") {
    return { state: "ready", identity, identityKey: key, person: coach };
  }
  if (identity.emailVerified && identity.email) {
    const byEmail = await sql<Person>(
      `${PERSON_SELECT} where lower(email) = lower($1) and role = 'salesperson' and identity_key is null and active = true`,
      [identity.email],
    );
    if (byEmail[0]) {
      await sql("update people set identity_key = $1 where id = $2 and identity_key is null", [
        key,
        byEmail[0].id,
      ]);
      const linked = await sql<Person>(`${PERSON_SELECT} where id = $1`, [byEmail[0].id]);
      if (linked[0]?.identity_key === key) {
        return { state: "ready", identity, identityKey: key, person: linked[0] };
      }
    }
  }
  return { state: "unclaimed", identity, identityKey: key };
}

export async function getViewerFromHeaders(headerList: Headers): Promise<Viewer> {
  const sessionPerson = await personFromSessionCookie(headerList);
  if (sessionPerson) {
    return { state: "ready", identity: null, identityKey: null, person: sessionPerson };
  }
  return viewerFromGrokIdentity(headerList);
}

export async function getViewer(): Promise<Viewer> {
  return getViewerFromHeaders(await headers());
}

export async function requirePersonRequest(request: Request): Promise<
  | {
      ok: true;
      identity: PersonIdentity | null;
      identityKey: string | null;
      person: Person | null;
      viewer: Viewer;
    }
  | { ok: false; response: Response }
> {
  const viewer = await getViewerFromHeaders(request.headers);
  if (viewer.state === "ready") {
    return {
      ok: true,
      identity: viewer.identity,
      identityKey: viewer.identityKey,
      person: viewer.person,
      viewer,
    };
  }
  if (viewer.state === "unclaimed") {
    return {
      ok: true,
      identity: viewer.identity,
      identityKey: viewer.identityKey,
      person: null,
      viewer,
    };
  }
  if (viewer.state === "not_person") {
    return {
      ok: false,
      response: Response.json({ error: "People only" }, { status: 403, headers: noStore() }),
    };
  }
  return {
    ok: false,
    response: Response.json({ error: "Sign in required" }, { status: 401, headers: noStore() }),
  };
}

export function noStore(): HeadersInit {
  return { "cache-control": "private, no-store" };
}

export function isCoach(person: Person): boolean {
  return person.role === "coach";
}
