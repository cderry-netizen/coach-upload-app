import { redirect } from "next/navigation";
import { CoachPasswordForm } from "@/components/CoachPasswordForm";
import { Shell } from "@/components/Shell";
import { getViewer } from "@/lib/auth";
import { getCoach } from "@/lib/calls";
import { apiTokenFingerprint, getApiToken } from "@/lib/token";

export default async function SettingsPage() {
  const viewer = await getViewer();
  if (viewer.state !== "ready") redirect("/");
  if (viewer.person.role !== "coach") redirect("/me");
  let token = "";
  let tokenError = "";
  const fingerprint = await apiTokenFingerprint();
  try {
    token = await getApiToken();
  } catch {
    tokenError = "The API token is not configured yet. Add the CALL_LOG_PERSONAL_TOKEN secret for this app, then reload this page.";
  }

  const coach = await getCoach();

  return (
    <Shell person={viewer.person}>
      <section className="mb-5 space-y-4 rounded-3xl bg-paper-2 p-5 ring-1 ring-line">
        <h2 className="font-serif text-2xl">Coach sign-in password</h2>
        <CoachPasswordForm
          email={coach?.email ?? "cderry@gmail.com"}
          passwordSet={Boolean(coach?.password_hash)}
        />
      </section>
      <section className="space-y-4 rounded-3xl bg-paper-2 p-5 ring-1 ring-line">
        <h2 className="font-serif text-2xl">Assistant API</h2>
        <p className="text-muted">
          Keep this token private. The coaching assistant uses it to list new uploads, download files, and post score drafts. Feedback still stays hidden until you click Approve & release.
        </p>
        <div>
          <p className="text-sm font-medium">API token</p>
          {tokenError ? (
            <p className="mt-2 text-sm text-clay">{tokenError}</p>
          ) : (
            <code className="mt-2 block overflow-x-auto rounded-xl bg-paper px-3 py-3 text-sm ring-1 ring-line">{token}</code>
          )}
          <p className="mt-3 rounded-2xl bg-paper px-3 py-3 text-sm ring-1 ring-line">
            configured: {fingerprint.configured ? "yes" : "no"}, length {fingerprint.configured ? fingerprint.length : 0}, sha256 first 8 hex: {fingerprint.configured ? fingerprint.sha256Prefix : "none"}
          </p>
          <p className="mt-2 text-sm text-muted">
            This check uses the trimmed CALL_LOG_PERSONAL_TOKEN value, or an earlier token name while that secret is unset. It never shows the token. Compare the length and the first 8 hex characters of the SHA-256 hash with the vault copy.
          </p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-medium">Endpoints</p>
          <ul className="list-disc space-y-1 pl-5 text-muted">
            <li>GET /api/v1/uploads?since=TIMESTAMP</li>
            <li>GET /api/v1/uploads/CALL_ID</li>
            <li>GET /api/v1/uploads/CALL_ID/file</li>
            <li>POST /api/v1/uploads/CALL_ID/score</li>
          </ul>
          <p className="text-muted">Send the token as Authorization: Bearer TOKEN.</p>
          <p className="text-muted">
            Score posts may send {"{score, feedback}"} or {"{scores:{situation, problem, implication, need_payoff, listen, adapt, overall}, feedback, improvements:[...], summary}"} .
            Scores stay hidden from the salesperson until you click Approve & release.
          </p>
        </div>
      </section>
    </Shell>
  );
}
