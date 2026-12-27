import Link from "next/link";
import { formatWhen } from "@/lib/format";
import type { CoachingCall } from "@/lib/coaching";

export function ImprovementsList({
  calls,
  callHref,
  empty,
}: {
  calls: CoachingCall[];
  callHref: (id: string) => string;
  empty: string;
}) {
  const withNotes = calls.filter((call) => call.improvements.length > 0 || call.feedback);
  if (withNotes.length === 0) {
    return <p className="text-sm text-muted">{empty}</p>;
  }
  return (
    <div className="space-y-3">
      {withNotes.map((call) => (
        <article key={call.id} className="rounded-2xl bg-paper p-4 ring-1 ring-line">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">{call.prospectName || "Sales call"}</p>
            <Link href={callHref(call.id)} className="inline-flex min-h-11 items-center text-sm text-forest">
              Open call
            </Link>
          </div>
          <p className="text-sm text-muted">{formatWhen(call.createdAt)}</p>
          {call.improvements.length > 0 ? (
            <ul className="mt-3 list-disc space-y-1 pl-5">
              {call.improvements.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
          {call.feedback ? <p className="mt-3 whitespace-pre-wrap text-sm">{call.feedback}</p> : null}
        </article>
      ))}
    </div>
  );
}
