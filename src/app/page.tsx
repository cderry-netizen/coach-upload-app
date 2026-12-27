import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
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

  return (
    <Shell>
      <section className="mx-auto max-w-lg">
        <p className="rounded-2xl bg-paper-2 p-5 ring-1 ring-line">Ask your coach to add you.</p>
      </section>
    </Shell>
  );
}
