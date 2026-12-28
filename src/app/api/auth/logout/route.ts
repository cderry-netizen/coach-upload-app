import { noStore } from "@/lib/auth";
import { clearSessionCookie, deleteSessionCookie } from "@/lib/sessions";

export async function POST(request: Request) {
  await deleteSessionCookie(request.headers);
  return Response.json(
    { ok: true, redirect: "/login" },
    {
      headers: {
        ...noStore(),
        "set-cookie": clearSessionCookie(request),
      },
    },
  );
}
