import { noStore, requirePersonRequest } from "@/lib/auth";
import { canViewCall, getCall } from "@/lib/calls";
import { sql } from "@/lib/db";
import { isUuid } from "@/lib/validate";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePersonRequest(request);
  if (!auth.ok) return auth.response;
  if (!auth.person) {
    return Response.json({ error: "Claim an account first." }, { status: 403, headers: noStore() });
  }
  const { id } = await context.params;
  if (!isUuid(id)) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const call = await getCall(id);
  if (!call || !canViewCall(auth.person, call) || (call.source_type !== "file" && call.source_type !== "voice")) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const files = await sql<{ bytes: Uint8Array }>("select bytes from call_files where call_id = $1", [id]);
  const bytes = files[0]?.bytes;
  if (!bytes) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const filename = (call.file_name ?? "call-file").replace(/["\r\n]/g, "_");
  const mime = call.file_mime || "application/octet-stream";
  const inline = call.source_type === "voice" || mime.startsWith("audio/");
  return new Response(Buffer.from(bytes), {
    headers: {
      ...noStore(),
      "content-type": mime,
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${filename}"`,
    },
  });
}
