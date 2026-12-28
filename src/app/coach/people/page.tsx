import Link from "next/link";
import { redirect } from "next/navigation";
import { AddPersonForm } from "@/components/AddPersonForm";
import { CopySignInLink } from "@/components/CopySignInLink";
import { SetEmailForm } from "@/components/SetEmailForm";
import { Shell } from "@/components/Shell";
import { getViewer } from "@/lib/auth";
import { getCoach, listSalespeople } from "@/lib/calls";

export default async function PeoplePage() {
  const viewer = await getViewer();
  if (viewer.state !== "ready") redirect("/");
  if (viewer.person.role !== "coach") redirect("/me");
  const coach = await getCoach();
  const salespeople = await listSalespeople();

  return (
    <Shell person={viewer.person}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <AddPersonForm />
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">People</h2>
          <div className="rounded-2xl bg-paper-2 p-4 ring-1 ring-line">
            <p className="font-semibold">{coach?.name ?? "Coach"}</p>
            <p className="text-sm text-muted">
              {coach?.identity_key ? "Coach account locked to the publisher" : "Coach account opens for the publisher on sign-in"}
            </p>
          </div>
          {salespeople.map((person) => (
            <div key={person.id} className="rounded-2xl bg-paper-2 p-4 ring-1 ring-line">
              <Link href={`/coach/people/${person.id}`} className="block min-h-11">
                <p className="font-semibold">{person.name}</p>
                <p className="text-sm text-muted">
                  {person.company ?? "No company"} · {person.password_hash ? "Password set" : "Needs sign-in link"}
                  {person.email ? ` · ${person.email}` : " · No sign-in email yet"}
                </p>
              </Link>
              {person.identity_key ? null : <SetEmailForm personId={person.id} email={person.email} />}
              {person.email ? <CopySignInLink personId={person.id} /> : null}
            </div>
          ))}
        </section>
      </div>
    </Shell>
  );
}
