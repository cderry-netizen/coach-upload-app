import { SetupForm } from "@/components/SetupForm";
import { Shell } from "@/components/Shell";
import { sql } from "@/lib/db";
import { hashSecretToken } from "@/lib/passwords";

export default async function SetupPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  const validToken = /^[a-f0-9]{64}$/.test(token);
  const rows = validToken
    ? await sql<{ name: string; email: string | null }>(
        `select p.name, p.email
           from setup_tokens t
           join people p on p.id = t.person_id
          where t.token_hash = $1
            and t.used_at is null
            and t.expires_at > now()
            and p.active = true`,
        [hashSecretToken(token)],
      )
    : [];
  const person = rows[0];

  return (
    <Shell>
      <div className="mx-auto max-w-lg">
        {person?.email ? (
          <SetupForm token={token} name={person.name} email={person.email} />
        ) : (
          <p className="rounded-2xl bg-paper-2 p-5 ring-1 ring-line">
            This sign-in link is invalid, expired, or already used. Ask your coach for a fresh link.
          </p>
        )}
      </div>
    </Shell>
  );
}
