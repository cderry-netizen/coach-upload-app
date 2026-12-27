import Link from "next/link";
import { redirect } from "next/navigation";
import { CallOutcomeNotes } from "@/components/CallOutcomeNotes";
import { NeedsCoachingBadge, OutcomePill, Shell, StatusPill } from "@/components/Shell";
import { getViewer } from "@/lib/auth";
import { listCalls, listSalespeople, weekStartUtc } from "@/lib/calls";
import { formatWhen, uploadTypeLabel } from "@/lib/format";
import { needsCoaching } from "@/lib/neither";

export default async function CoachHomePage({
  searchParams,
}: {
  searchParams: Promise<{ person?: string }>;
}) {
  const viewer = await getViewer();
  if (viewer.state !== "ready") redirect("/");
  if (viewer.person.role !== "coach") redirect("/me");

  const { person: personFilter } = await searchParams;
  const salespeople = await listSalespeople();
  const calls = await listCalls({});
  const weekStart = weekStartUtc();
  const selected = salespeople.find((person) => person.id === personFilter);
  const feed = selected ? calls.filter((call) => call.salesperson_id === selected.id) : calls;

  return (
    <Shell person={viewer.person}>
      <div className="space-y-6">
        <section className="grid gap-3 sm:grid-cols-2">
          {salespeople.map((person) => {
            const theirs = calls.filter((call) => call.salesperson_id === person.id);
            const week = theirs.filter((call) => new Date(call.created_at) >= weekStart);
            const waiting = theirs.filter((call) => call.status !== "feedback_ready").length;
            const sales = week.filter((call) => call.outcome === "sale").length;
            const next = week.filter((call) => call.outcome === "next_step").length;
            const neither = week.filter((call) => call.outcome === "neither").length;
            const coachingCount = theirs.filter((call) => needsCoaching(call.outcome, call.status)).length;
            return (
              <Link
                key={person.id}
                href={`/coach/people/${person.id}`}
                className="rounded-3xl bg-paper-2 p-5 ring-1 ring-line"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl">{person.name}</h2>
                    <p className="text-sm text-muted">{person.company ?? "Salesperson"}</p>
                  </div>
                  <span className="rounded-full bg-paper px-3 py-1 text-sm ring-1 ring-line">
                    {week.length} this week
                  </span>
                </div>
                {coachingCount > 0 ? (
                  <p className="mt-3 inline-flex rounded-full bg-amber px-3 py-1 text-sm font-semibold text-amber-ink">
                    Needs coaching: {coachingCount}
                  </p>
                ) : null}
                <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <dt className="text-muted">Sale</dt>
                    <dd className="font-semibold">{sales}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Next step</dt>
                    <dd className="font-semibold">{next}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Neither</dt>
                    <dd className="font-semibold">{neither}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Waiting for feedback</dt>
                    <dd className="font-semibold">{waiting}</dd>
                  </div>
                </dl>
              </Link>
            );
          })}
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl">Completions</h2>
              <p className="text-sm text-muted">Week starts Monday, UTC. Open a person card for their profile, or filter the feed below.</p>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <Link href="/coach" className={`inline-flex min-h-11 items-center rounded-full px-3 ring-1 ring-line ${!selected ? "bg-forest text-white" : "bg-paper-2 text-ink"}`}>
                Everyone
              </Link>
              {salespeople.map((person) => (
                <Link
                  key={person.id}
                  href={`/coach?person=${person.id}`}
                  className={`inline-flex min-h-11 items-center rounded-full px-3 ring-1 ring-line ${selected?.id === person.id ? "bg-forest text-white" : "bg-paper-2 text-ink"}`}
                >
                  {person.name}
                </Link>
              ))}
            </div>
          </div>
          {feed.length === 0 ? (
            <p className="rounded-2xl bg-paper-2 p-5 text-muted ring-1 ring-line">No calls uploaded yet.</p>
          ) : (
            feed.map((call) => (
              <Link
                key={call.id}
                href={`/coach/calls/${call.id}`}
                className={`block min-h-11 rounded-2xl p-4 ring-1 ${needsCoaching(call.outcome, call.status) ? "bg-amber/40 ring-amber" : "bg-paper-2 ring-line"}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">
                    {call.salesperson_name}
                    {call.prospect_name ? ` · ${call.prospect_name}` : ""}
                  </p>
                  <span className="flex flex-wrap items-center gap-2">
                    {needsCoaching(call.outcome, call.status) ? <NeedsCoachingBadge /> : null}
                    <StatusPill status={call.status} />
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
                  <span>{formatWhen(call.created_at)}</span>
                  <OutcomePill outcome={call.outcome} />
                  <span>{uploadTypeLabel(call.source_type)}</span>
                  {call.status !== "feedback_ready" ? <span>Waiting for feedback</span> : null}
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
