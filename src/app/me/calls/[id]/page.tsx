import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CallOutcomeNotes } from "@/components/CallOutcomeNotes";
import { OutcomePill, Shell, StatusPill } from "@/components/Shell";
import { getViewer } from "@/lib/auth";
import { canViewCall, getCall, publicCall } from "@/lib/calls";
import { salespersonCallView } from "@/lib/coaching";
import { callHasFile, formatBytes, formatWhen, uploadTypeLabel } from "@/lib/format";
import { isUuid } from "@/lib/validate";
import { SpinScoreGrid } from "@/components/SpinScores";
import { ImprovementPinButton } from "@/components/ImprovementPinButton";
import { listPins } from "@/lib/pins";

export default async function MyCallPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer();
  if (viewer.state !== "ready") redirect("/");
  if (viewer.person.role === "coach") redirect("/coach");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const call = await getCall(id);
  if (!call || !canViewCall(viewer.person, call)) notFound();
  const view = publicCall(viewer.person, call);
  const coaching = salespersonCallView(call);
  const pins = coaching ? await listPins(viewer.person.id) : [];
  const pinnedItems = new Set(pins.filter((pin) => pin.call_id === call.id).map((pin) => pin.item_text));

  return (
    <Shell person={viewer.person}>
      <p className="mb-4">
        <Link href="/me" className="inline-flex min-h-11 items-center text-sm text-forest">
          Back to home
        </Link>
      </p>
      <article className="space-y-4 rounded-3xl bg-paper-2 p-5 ring-1 ring-line">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-2xl">{view.prospectName || "Sales call"}</h2>
          <StatusPill status={view.status} />
        </div>
        <p className="text-sm text-muted">{formatWhen(view.createdAt)}</p>
        <div className="flex flex-wrap items-center gap-2">
          <OutcomePill outcome={view.outcome} />
          <span className="rounded-full bg-paper px-2.5 py-1 text-xs font-medium text-ink ring-1 ring-line">
            {uploadTypeLabel(view.sourceType)}
          </span>
        </div>
        <CallOutcomeNotes
          nextStep={view.nextStep}
          neitherReason={view.neitherReason}
          neitherDetail={view.neitherDetail}
        />
        {view.note ? <p>{view.note}</p> : null}
        {view.sourceType === "link" && view.linkUrl ? (
          <p>
            <a className="inline-flex min-h-11 items-center text-forest underline" href={view.linkUrl} target="_blank" rel="noreferrer">
              Open recording link
            </a>
          </p>
        ) : callHasFile(view.sourceType) ? (
          <div className="space-y-2">
            {view.sourceType === "voice" || (view.fileMime ?? "").startsWith("audio/") ? (
              <audio className="w-full" controls src={`/api/calls/${view.id}/file`} preload="metadata" />
            ) : null}
            <p>
              <a className="inline-flex min-h-11 items-center text-forest underline" href={`/api/calls/${view.id}/file`}>
                Download {view.fileName} {formatBytes(view.fileSize)}
              </a>
            </p>
          </div>
        ) : null}
        <section className="rounded-2xl bg-paper p-4">
          <h3 className="font-semibold">Feedback</h3>
          {coaching ? (
            <div className="mt-2 space-y-3">
              <SpinScoreGrid scores={coaching.scores} score={coaching.score} />
              {coaching.improvements.length > 0 ? (
                <ul className="space-y-3">
                  {coaching.improvements.map((item) => (
                    <li key={item} className="flex flex-wrap items-start justify-between gap-3">
                      <span>{item}</span>
                      <ImprovementPinButton callId={call.id} item={item} pinned={pinnedItems.has(item)} />
                    </li>
                  ))}
                </ul>
              ) : null}
              {coaching.feedback ? <p className="whitespace-pre-wrap">{coaching.feedback}</p> : null}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">Feedback will show here after Chris releases it.</p>
          )}
        </section>
      </article>
    </Shell>
  );
}
