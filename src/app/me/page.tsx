import Link from "next/link";
import { redirect } from "next/navigation";
import { OutcomePill, Shell, StatusPill } from "@/components/Shell";
import { UploadForm } from "@/components/UploadForm";
import { getViewer } from "@/lib/auth";
import { listCalls, publicCall } from "@/lib/calls";
import { formatWhen, uploadTypeLabel } from "@/lib/format";

export default async function MyCallsPage() {
  const viewer = await getViewer();
  if (viewer.state !== "ready") redirect("/");
  if (viewer.person.role === "coach") redirect("/coach");
  const calls = (await listCalls({ salespersonId: viewer.person.id })).map((call) => publicCall(viewer.person, call));

  return (
    <Shell person={viewer.person}>
      <div className="space-y-6">
        <Link
          href="/me/coaching"
          className="block rounded-3xl bg-forest p-5 text-white"
        >
          <p className="text-sm uppercase tracking-[0.16em] text-white/80">Right before a call</p>
          <h2 className="mt-1 font-serif text-2xl">My coaching</h2>
          <p className="mt-2 text-sm text-white/90">See the pinned list, your SPIN scores, and released improvements.</p>
        </Link>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <UploadForm />
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">Your calls</h2>
          {calls.length === 0 ? (
            <p className="rounded-2xl bg-paper-2 p-5 text-muted ring-1 ring-line">No calls yet. Upload your first finished call.</p>
          ) : (
            calls.map((call) => (
              <Link
                key={call.id}
                href={`/me/calls/${call.id}`}
                className="block min-h-11 rounded-2xl bg-paper-2 p-4 ring-1 ring-line"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{call.prospectName || "Sales call"}</p>
                  <StatusPill status={call.status} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
                  <span>{formatWhen(call.createdAt)}</span>
                  <OutcomePill outcome={call.outcome} />
                  <span>{uploadTypeLabel(call.sourceType)}</span>
                </div>
              </Link>
            ))
          )}
        </section>
        </div>
      </div>
    </Shell>
  );
}
