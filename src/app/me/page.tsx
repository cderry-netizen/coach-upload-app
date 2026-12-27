import Link from "next/link";
import { redirect } from "next/navigation";
import { SuggestionsPanel } from "@/components/SuggestionsPanel";
import { HabitsPanel } from "@/components/HabitsPanel";
import { CallOutcomeNotes } from "@/components/CallOutcomeNotes";
import { OutcomePill, Shell, StatusPill } from "@/components/Shell";
import { SpinAverageTable } from "@/components/SpinAverageTable";
import { SpinScoreGrid, SpinTrend } from "@/components/SpinScores";
import { UploadPanel } from "@/components/UploadPanel";
import { getViewer } from "@/lib/auth";
import { getSalesperson, listCalls, publicCall } from "@/lib/calls";
import { latestScores, releasedAverageCalls, salespersonCallView, scoredTrend } from "@/lib/coaching";
import { combinedHabits, listHabits } from "@/lib/habits";
import { suggestionsFor } from "@/lib/pins";
import { formatWhen, uploadTypeLabel } from "@/lib/format";

export default async function MyHomePage() {
  const viewer = await getViewer();
  if (viewer.state !== "ready") redirect("/");
  if (viewer.person.role === "coach") redirect("/coach");

  const person = await getSalesperson(viewer.person.id);
  const calls = await listCalls({ salespersonId: viewer.person.id });
  const released = calls.map(salespersonCallView).filter((call) => call !== null);
  const trend = scoredTrend(released);
  const visibleCalls = calls.map((call) => publicCall(viewer.person, call));
  const suggestions = person ? await suggestionsFor(person) : [];
  const habits = person ? combinedHabits(calls, await listHabits(person.id), (callId) => `/me/calls/${callId}`) : [];

  return (
    <Shell person={viewer.person}>
      <div className="mx-auto flex max-w-2xl flex-col gap-5 pb-28 sm:pb-0">
        <SuggestionsPanel items={suggestions} mode="salesperson" personId={viewer.person.id} />
        <UploadPanel />
        <section className="space-y-4 rounded-3xl bg-paper-2 p-5 ring-1 ring-line">
          <h2 className="font-serif text-2xl">SPIN scores</h2>
          <SpinScoreGrid scores={latestScores(released)} score={trend[0]?.score} />
          <SpinAverageTable calls={releasedAverageCalls(calls)} markUnreleased={false} />
          <SpinTrend calls={trend} />
        </section>
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">New habits I have created</h2>
          <HabitsPanel
            entries={habits}
            mode="salesperson"
            personId={viewer.person.id}
            firstName={viewer.person.name.split(" ")[0] ?? "you"}
            empty="Your new habits will show here after your coach approves them."
          />
        </section>
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">Your calls</h2>
          {visibleCalls.length === 0 ? (
            <p className="rounded-2xl bg-paper-2 p-5 text-muted ring-1 ring-line">No calls yet. Upload your first finished call.</p>
          ) : (
            visibleCalls.map((call) => (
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
                <div className="mt-2 text-sm">
                  <CallOutcomeNotes
                    nextStep={call.nextStep}
                    neitherReason={call.neitherReason}
                    neitherDetail={call.neitherDetail}
                  />
                </div>
              </Link>
            ))
          )}
        </section>
      </div>
    </Shell>
  );
}
