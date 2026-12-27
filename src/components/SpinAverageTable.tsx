"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AVERAGE_KEYS,
  AVERAGE_WINDOWS,
  categoryWindow,
  windowCalls,
  type AverageCall,
  type AverageKey,
} from "@/lib/coaching";
import { formatWhen } from "@/lib/format";
import { neitherReasonLabel } from "@/lib/neither";

const LABELS: Record<AverageKey, string> = {
  situation: "Situation",
  problem: "Problem",
  implication: "Implication",
  need_payoff: "Need-payoff",
  listen: "Listening",
  adapt: "Adapting",
};

const WINDOW_LABELS: Record<(typeof AVERAGE_WINDOWS)[number], string> = {
  1: "Last call",
  3: "Last 3",
  7: "Last 7",
  10: "Last 10",
};

function outcomeLabel(outcome: AverageCall["outcome"]): string {
  return outcome === "sale" ? "Sale" : outcome === "next_step" ? "Next step" : "Neither";
}

export function SpinAverageTable({
  calls,
  markUnreleased,
}: {
  calls: AverageCall[];
  markUnreleased: boolean;
}) {
  const [openWindow, setOpenWindow] = useState<number | null>(null);
  const openCalls = openWindow === null ? [] : windowCalls(calls, openWindow);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[28rem] border-separate border-spacing-y-1 text-left text-sm">
          <thead>
            <tr className="text-xs text-muted">
              <th className="px-2 py-1 font-medium">Category</th>
              {AVERAGE_WINDOWS.map((window) => (
                <th key={window} className="px-2 py-1 font-medium">
                  <span className="block">{WINDOW_LABELS[window]}</span>
                  <button
                    type="button"
                    onClick={() => setOpenWindow((current) => (current === window ? null : window))}
                    className="mt-1 inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-forest ring-1 ring-line"
                    aria-expanded={openWindow === window}
                  >
                    See calls
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {AVERAGE_KEYS.map((key) => (
              <tr key={key} className="bg-paper">
                <th className="rounded-l-xl px-2 py-2 font-medium">{LABELS[key]}</th>
                {AVERAGE_WINDOWS.map((window, index) => {
                  const cell = categoryWindow(calls, key, window);
                  const marked = markUnreleased && cell.unreleased;
                  return (
                    <td
                      key={window}
                      className={`px-2 py-2 ${index === AVERAGE_WINDOWS.length - 1 ? "rounded-r-xl" : ""}`}
                    >
                      <span>{cell.text}</span>
                      {marked ? <span className="mt-0.5 block text-xs text-clay">Unreleased</span> : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {openWindow !== null ? (
        <section className="space-y-3 rounded-2xl bg-paper p-3 ring-1 ring-line">
          <h3 className="font-semibold">
            {openWindow === 1 ? "Last call" : `Calls in the last ${openWindow}`}
          </h3>
          {openCalls.length === 0 ? (
            <p className="text-sm text-muted">No scored calls in this window.</p>
          ) : (
            openCalls.map((call) => (
              <article key={call.id} className="space-y-2 rounded-2xl bg-paper-2 p-3 ring-1 ring-line">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{call.prospectName || "Sales call"}</p>
                  <Link href={call.href} className="inline-flex min-h-11 items-center text-sm text-forest">
                    Open call
                  </Link>
                </div>
                <p className="text-sm text-muted">
                  {formatWhen(call.createdAt)} · {outcomeLabel(call.outcome)}
                  {markUnreleased && call.callUnreleased ? " · Unreleased" : ""}
                </p>
                {call.nextStep ? <p className="text-sm">Next step: {call.nextStep}</p> : null}
                {call.neitherReason || call.neitherDetail ? (
                  <p className="text-sm">
                    What went wrong: {neitherReasonLabel(call.neitherReason) ?? "Neither"}
                    {call.neitherDetail ? `. ${call.neitherDetail}` : ""}
                  </p>
                ) : null}
                <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                  {AVERAGE_KEYS.map((key) => (
                    <div key={key}>
                      <dt className="text-muted">{LABELS[key]}</dt>
                      <dd>{call.scores[key] ?? "—"}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-sm leading-6">{call.summary}</p>
              </article>
            ))
          )}
        </section>
      ) : null}
    </div>
  );
}
