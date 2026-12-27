import Link from "next/link";
import { redirect } from "next/navigation";
import { BeforeNextCallList } from "@/components/BeforeNextCallList";
import { ImprovementsList } from "@/components/ImprovementsList";
import { Shell } from "@/components/Shell";
import { SpinScoreGrid, SpinTrend } from "@/components/SpinScores";
import { getViewer } from "@/lib/auth";
import { getSalesperson, listCalls } from "@/lib/calls";
import { latestScores, pinnedList, salespersonCallView, scoredTrend } from "@/lib/coaching";

export default async function MyCoachingPage() {
  const viewer = await getViewer();
  if (viewer.state !== "ready") redirect("/");
  if (viewer.person.role === "coach") redirect("/coach");

  const person = await getSalesperson(viewer.person.id);
  const calls = await listCalls({ salespersonId: viewer.person.id });
  const released = calls.map(salespersonCallView).filter((call) => call !== null);
  const trend = scoredTrend(released);

  return (
    <Shell person={viewer.person}>
      <div className="mx-auto flex max-w-2xl flex-col gap-5">
        <div>
          <h2 className="font-serif text-3xl">My coaching</h2>
          <p className="mt-1 text-sm text-muted">Open this right before a call. Only released notes are shown.</p>
        </div>
        <BeforeNextCallList items={person ? pinnedList(person) : []} />
        <section className="space-y-4 rounded-3xl bg-paper-2 p-5 ring-1 ring-line">
          <h3 className="font-serif text-2xl">SPIN scores</h3>
          <SpinScoreGrid scores={latestScores(released)} score={trend[0]?.score} />
          <SpinTrend calls={trend} />
        </section>
        <section className="space-y-3">
          <h3 className="font-serif text-2xl">Improvements</h3>
          <ImprovementsList
            calls={released}
            callHref={(callId) => `/me/calls/${callId}`}
            empty="Released improvements will show here after Chris approves them."
          />
        </section>
        <p>
          <Link href="/me" className="inline-flex min-h-11 items-center text-sm text-forest">
            Back to my calls
          </Link>
        </p>
      </div>
    </Shell>
  );
}
