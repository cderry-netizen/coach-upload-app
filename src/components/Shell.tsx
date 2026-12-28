import Link from "next/link";
import { SignOutButton } from "@/components/SignOutButton";
import type { Person } from "@/lib/auth";

export function Shell({
  person,
  children,
}: {
  person?: Person | null;
  children: React.ReactNode;
}) {
  const coach = person?.role === "coach";
  return (
    <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col px-4 pb-16 pt-5 sm:px-6">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest">Call Log</p>
          {coach ? <h1 className="font-serif text-3xl text-ink">Sales call coaching</h1> : null}
        </div>
        {person ? (
          <nav className="flex flex-wrap items-center gap-2 text-sm">
            {coach ? (
              <>
                <NavLink href="/coach">Overview</NavLink>
                <NavLink href="/coach/people">People</NavLink>
                <NavLink href="/coach/settings">Settings</NavLink>
              </>
            ) : null}
            <span className="rounded-full bg-paper-2 px-3 py-1 text-muted ring-1 ring-line">
              {person.name}
            </span>
            <SignOutButton />
          </nav>
        ) : null}
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center rounded-full px-3 text-ink ring-1 ring-line hover:bg-paper-2"
    >
      {children}
    </Link>
  );
}

export function StatusPill({ status }: { status: string }) {
  const label = status === "scored" ? "Scored" : status === "feedback_ready" ? "Feedback ready" : "Uploaded";
  const tone =
    status === "feedback_ready"
      ? "bg-forest text-white"
      : status === "scored"
        ? "bg-[#efe4c8] text-ink"
        : "bg-paper-2 text-muted ring-1 ring-line";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{label}</span>;
}

export function OutcomePill({ outcome }: { outcome: string }) {
  const label = outcome === "sale" ? "Sale" : outcome === "next_step" ? "Next step" : "Neither";
  return <span className="rounded-full bg-paper-2 px-2.5 py-1 text-xs font-medium text-ink ring-1 ring-line">{label}</span>;
}

export function NeedsCoachingBadge() {
  return (
    <span className="rounded-full bg-amber px-2.5 py-1 text-xs font-semibold text-amber-ink">
      Needs coaching
    </span>
  );
}
