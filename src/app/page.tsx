import { redirect } from "next/navigation";
import { ClaimForm } from "@/components/ClaimForm";
import { Shell } from "@/components/Shell";
import { getCoach, listSalespeople } from "@/lib/calls";
import { getViewer } from "@/lib/auth";

export default async function HomePage() {
  const viewer = await getViewer();
  if (viewer.state === "signed_out") {
    return (
      <Shell>
        <p className="rounded-2xl bg-paper-2 p-5 ring-1 ring-line">Sign in to open Call Log.</p>
      </Shell>
    );
  }
  if (viewer.state === "not_person") {
    return (
      <Shell>
        <p className="rounded-2xl bg-paper-2 p-5 ring-1 ring-line">This app is for people signed in with Grok Bot.</p>
      </Shell>
    );
  }
  if (viewer.state === "ready") {
    redirect(viewer.person.role === "coach" ? "/coach" : "/me");
  }

  const coach = await getCoach();
  const salespeople = await listSalespeople();
  const seats = [
    ...(coach && !coach.identity_key ? [{ id: coach.id, name: coach.name, company: coach.company, role: coach.role }] : []),
    ...salespeople
      .filter((person) => !person.identity_key)
      .map((person) => ({ id: person.id, name: person.name, company: person.company, role: person.role })),
  ];

  return (
    <Shell>
      <section className="mx-auto max-w-lg space-y-4">
        <h2 className="font-serif text-2xl">Choose your account</h2>
        <p className="text-muted">
          Call Log uses your Grok Bot sign-in. Pick the name that belongs to you. After that, this sign-in stays tied to that account.
        </p>
        {seats.length === 0 ? (
          <p className="rounded-2xl bg-paper-2 p-5 ring-1 ring-line">
            No open account is waiting. Ask Chris to add you, then come back to this page.
          </p>
        ) : (
          <ClaimForm seats={seats} coachOpen={Boolean(coach && !coach.identity_key)} />
        )}
      </section>
    </Shell>
  );
}
