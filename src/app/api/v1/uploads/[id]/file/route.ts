import { noStore } from "@/lib/auth";
import { requireApiToken } from "@/lib/apiAuth";
import { getCall } from "@/lib/calls";
import { sql } from "@/lib/db";
import { isUuid, servedCallFile } from "@/lib/validate";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireApiToken(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!isUuid(id)) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const call = await getCall(id);
  if (!call) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  if (call.source_type === "link") {
    return Response.json(
      { error: "This upload is a link, not a file.", linkUrl: call.link_url },
      { status: 400, headers: noStore() },
    );
  }
  if (call.source_type !== "file" && call.source_type !== "voice" && call.source_type !== "import") {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const files = await sql<{ bytes: Uint8Array }>("select bytes from call_files where call_id = $1", [id]);
  const bytes = files[0]?.bytes;
  if (!bytes) {
    return Response.json({ error: "Not found" }, { status: 404, headers: noStore() });
  }
  const served = servedCallFile({
    fileName: call.file_name,
    fileMime: call.file_mime,
    sourceType: call.source_type,
    allowInlineAudio: false,
  });
  return new Response(Buffer.from(bytes), {
    headers: {
      ...noStore(),
      "content-type": served.contentType,
      "content-disposition": served.disposition,
      "x-content-type-options": "nosniff",
    },
  });
}
