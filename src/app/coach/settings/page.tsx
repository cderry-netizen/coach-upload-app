import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { getViewer } from "@/lib/auth";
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
    tokenError = "The API token is not configured yet. Add the CALL_LOG_API_TOKEN secret for this app, then reload this page.";
  }

  return (
    <Shell person={viewer.person}>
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
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
            <div className="rounded-2xl bg-paper px-3 py-3 ring-1 ring-line">
              <dt className="text-muted">Configured</dt>
              <dd className="font-semibold">{fingerprint.configured ? "Yes" : "No"}</dd>
            </div>
            <div className="rounded-2xl bg-paper px-3 py-3 ring-1 ring-line">
              <dt className="text-muted">Length</dt>
              <dd className="font-semibold">{fingerprint.configured ? fingerprint.length : "—"}</dd>
            </div>
            <div className="rounded-2xl bg-paper px-3 py-3 ring-1 ring-line">
              <dt className="text-muted">SHA-256 prefix</dt>
              <dd className="font-semibold">{fingerprint.configured ? fingerprint.sha256Prefix : "—"}</dd>
            </div>
          </dl>
          <p className="mt-2 text-sm text-muted">
            Compare the length and the first 8 characters of the SHA-256 hash with the vault copy. The hash prefix does not reveal the token.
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
