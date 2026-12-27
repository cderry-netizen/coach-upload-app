import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CallOutcomeNotes } from "@/components/CallOutcomeNotes";
import { CoachFeedbackForm } from "@/components/CoachFeedbackForm";
import { NeedsCoachingBadge, OutcomePill, Shell, StatusPill } from "@/components/Shell";
import { needsCoaching } from "@/lib/neither";
import { getViewer } from "@/lib/auth";
import { getCall } from "@/lib/calls";
import { draftScores } from "@/lib/coaching";
import { callHasFile, formatBytes, formatWhen, uploadTypeLabel } from "@/lib/format";
import { asStringList, isUuid } from "@/lib/validate";

export default async function CoachCallPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer();
  if (viewer.state !== "ready") redirect("/");
  if (viewer.person.role !== "coach") redirect("/me");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const call = await getCall(id);
  if (!call) notFound();

  return (
    <Shell person={viewer.person}>
      <p className="mb-4">
        <Link href="/coach" className="inline-flex min-h-11 items-center text-sm text-forest">
          Back to overview
        </Link>
      </p>
      <article className="space-y-5 rounded-3xl bg-paper-2 p-5 ring-1 ring-line">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl">{call.prospect_name || "Sales call"}</h2>
            <p className="text-sm text-muted">
              <Link href={`/coach/people/${call.salesperson_id}`} className="text-forest">
                {call.salesperson_name}
              </Link>
              {call.salesperson_company ? ` · ${call.salesperson_company}` : ""} · {formatWhen(call.created_at)}
            </p>
          </div>
          <StatusPill status={call.status} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OutcomePill outcome={call.outcome} />
          {needsCoaching(call.outcome, call.status) ? <NeedsCoachingBadge /> : null}
          <span className="rounded-full bg-paper px-2.5 py-1 text-xs font-medium text-ink ring-1 ring-line">
            {uploadTypeLabel(call.source_type)}
          </span>
        </div>
        <CallOutcomeNotes
          nextStep={call.next_step}
          neitherReason={call.neither_reason}
          neitherDetail={call.neither_detail}
        />
        {call.note ? <p>{call.note}</p> : null}
        {call.source_type === "link" && call.link_url ? (
          <p>
            <a className="inline-flex min-h-11 items-center text-forest underline" href={call.link_url} target="_blank" rel="noreferrer">
              Open recording link
            </a>
          </p>
        ) : callHasFile(call.source_type) ? (
          <div className="space-y-2">
            {call.source_type === "voice" || (call.file_mime ?? "").startsWith("audio/") ? (
              <audio className="w-full" controls src={`/api/calls/${call.id}/file`} preload="metadata" />
            ) : null}
            <p>
              <a className="inline-flex min-h-11 items-center text-forest underline" href={`/api/calls/${call.id}/file`}>
                Download {call.file_name} {formatBytes(call.file_size)}
              </a>
            </p>
          </div>
        ) : null}
        <CoachFeedbackForm
          callId={call.id}
          score={call.score}
          scores={draftScores(call)}
          feedback={call.feedback_draft ?? call.feedback_released}
          improvements={asStringList(call.improvements_draft ?? call.improvements_released)}
          released={call.status === "feedback_ready"}
        />
      </article>
    </Shell>
  );
}
