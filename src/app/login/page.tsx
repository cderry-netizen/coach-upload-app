import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { Shell } from "@/components/Shell";
import { getViewer } from "@/lib/auth";

export default async function LoginPage() {
  const viewer = await getViewer();
  if (viewer.state === "ready") {
    redirect(viewer.person.role === "coach" ? "/coach" : "/me");
  }

  return (
    <Shell>
      <div className="mx-auto max-w-lg">
        <LoginForm />
      </div>
    </Shell>
  );
}
