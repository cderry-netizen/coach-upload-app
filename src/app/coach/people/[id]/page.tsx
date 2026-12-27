import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BeforeNextCallForm } from "@/components/BeforeNextCallForm";
import { SuggestionsPanel } from "@/components/SuggestionsPanel";
import { HabitsPanel } from "@/components/HabitsPanel";
import { CallOutcomeNotes } from "@/components/CallOutcomeNotes";
import { NeedsCoachingBadge, OutcomePill, Shell, StatusPill } from "@/components/Shell";
import { needsCoaching } from "@/lib/neither";
import { SpinAverageTable } from "@/components/SpinAverageTable";
import { SpinScoreGrid, SpinTrend } from "@/components/SpinScores";
import { getViewer } from "@/lib/auth";
import { getSalesperson, listCalls } from "@/lib/calls";
import { coachAverageCalls, coachCallView, latestScores, pinnedList, scoredTrend } from "@/lib/coaching";
import { formatWhen, uploadTypeLabel } from "@/lib/format";
import { combinedHabits, listHabits } from "@/lib/habits";
import { suggestionsFor } from "@/lib/pins";
import { isUuid } from "@/lib/validate";

export default async function CoachPersonPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer();
  if (viewer.state !== "ready") redirect("/");
  if (viewer.person.role !== "coach") redirect("/me");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const person = await getSalesperson(id);
  if (!person) notFound();

  const calls = await listCalls({ salespersonId: person.id });
  const views = calls.map(coachCallView);
  const trend = scoredTrend(views);
  const suggestions = await suggestionsFor(person);
  const habits = combinedHabits(calls, await listHabits(person.id), (callId) => `/coach/calls/${callId}`);

  return (
    <Shell person={viewer.person}>
      <p className="mb-4">
        <Link href="/coach/people" className="inline-flex min-h-11 items-center text-sm text-forest">
          Back to people
        </Link>
      </p>
      <div className="space-y-6">
        <section className="rounded-3xl bg-paper-2 p-5 ring-1 ring-line">
          <h2 className="font-serif text-3xl">{person.name}</h2>
          <p className="mt-1 text-muted">{person.company ?? "No company"}</p>
          <p className="mt-2 text-sm text-muted">
            {person.identity_key ? "Signed in" : "Waiting for sign-in"}
            {person.email ? ` · ${person.email}` : " · No sign-in email yet"}
          </p>
        </section>

        <section className="space-y-3 rounded-3xl bg-paper-2 p-5 ring-1 ring-line">
          <h3 className="font-serif text-2xl">Suggestions from previous calls</h3>
          <p className="text-sm text-muted">This is the same list the salesperson sees when they open Call Log.</p>
          <SuggestionsPanel
            items={suggestions}
            mode="coach"
            personId={person.id}
            empty="No suggestions yet. Save your own items below, or wait for a released call."
            showHeading={false}
          />
          <BeforeNextCallForm personId={person.id} items={pinnedList(person)} />
        </section>

        <section className="space-y-4 rounded-3xl bg-paper-2 p-5 ring-1 ring-line">
          <h3 className="font-serif text-2xl">SPIN scores</h3>
          <p className="text-sm text-muted">Latest scores, including drafts that are not released yet.</p>
          <SpinScoreGrid scores={latestScores(views)} score={trend[0]?.score} />
          <SpinAverageTable calls={coachAverageCalls(calls)} markUnreleased />
          <p className="text-sm text-muted">Averages use the latest scores. Unreleased scores are marked.</p>
          <SpinTrend calls={trend} />
        </section>

        <section className="space-y-3 rounded-3xl bg-paper-2 p-5 ring-1 ring-line">
          <h3 className="font-serif text-2xl">New habits I have created</h3>
          <p className="text-sm text-muted">Released coaching and habits this salesperson adds. Unreleased drafts stay on the call until you approve them.</p>
          <HabitsPanel
            entries={habits}
            mode="coach"
            personId={person.id}
            firstName={person.name.split(" ")[0] ?? person.name}
            empty="Their new habits will show here after you release feedback."
          />
        </section>

        <section className="space-y-3">
          <h3 className="font-serif text-2xl">Call history</h3>
          {calls.length === 0 ? (
            <p className="rounded-2xl bg-paper-2 p-5 text-muted ring-1 ring-line">No calls uploaded yet.</p>
          ) : (
            calls.map((call) => (
              <Link
                key={call.id}
                href={`/coach/calls/${call.id}`}
                className="block min-h-11 rounded-2xl bg-paper-2 p-4 ring-1 ring-line"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{call.prospect_name || "Sales call"}</p>
                  <StatusPill status={call.status} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
                  <span>{formatWhen(call.created_at)}</span>
                  <OutcomePill outcome={call.outcome} />
                  {needsCoaching(call.outcome, call.status) ? <NeedsCoachingBadge /> : null}
                  <span>{uploadTypeLabel(call.source_type)}</span>
                </div>
                <div className="mt-2 text-sm">
                  <CallOutcomeNotes
                    nextStep={call.next_step}
                    neitherReason={call.neither_reason}
                    neitherDetail={call.neither_detail}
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
