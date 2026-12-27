import { randomUUID } from "node:crypto";
import { isCoach, noStore, requirePersonRequest } from "@/lib/auth";
import { listCalls, publicCall } from "@/lib/calls";
import { withTransaction } from "@/lib/db";
import { MAX_FILE_BYTES } from "@/lib/limits";
import { isAllowedUpload, optionalNote, optionalProspect, parseHttpUrl, parseOutcome } from "@/lib/validate";

export async function GET(request: Request) {
  const auth = await requirePersonRequest(request);
  if (!auth.ok) return auth.response;
  if (!auth.person) {
    return Response.json({ error: "Claim an account first." }, { status: 403, headers: noStore() });
  }
  const url = new URL(request.url);
  const salespersonId = isCoach(auth.person) ? url.searchParams.get("person") ?? undefined : auth.person.id;
  const calls = await listCalls({ salespersonId: salespersonId || undefined });
  return Response.json(
    { calls: calls.map((call) => publicCall(auth.person!, call)) },
    { headers: noStore() },
  );
}

export async function POST(request: Request) {
  const auth = await requirePersonRequest(request);
  if (!auth.ok) return auth.response;
  if (!auth.person || auth.person.role !== "salesperson") {
    return Response.json({ error: "Only a salesperson can upload a call." }, { status: 403, headers: noStore() });
  }

  const form = await request.formData().catch(() => null);
  if (!form) {
    return Response.json({ error: "Send the call as a form." }, { status: 400, headers: noStore() });
  }
  const outcome = parseOutcome(form.get("outcome"));
  if (!outcome) {
    return Response.json({ error: "Pick Sale, Next step, or Neither." }, { status: 400, headers: noStore() });
  }
  const prospect = optionalProspect(form.get("prospect"));
  const note = optionalNote(form.get("note"));
  const mode = form.get("mode") === "link" ? "link" : "file";
  const id = randomUUID();

  if (mode === "link") {
    const link = parseHttpUrl(form.get("link"));
    if (!link) {
      return Response.json({ error: "Paste a valid http or https recording link." }, { status: 400, headers: noStore() });
    }
    await withTransaction(async (query) => {
      await query(
        `insert into calls (id, salesperson_id, outcome, prospect_name, note, source_type, link_url, status)
         values ($1, $2, $3, $4, $5, 'link', $6, 'uploaded')`,
        [id, auth.person!.id, outcome, prospect, note, link],
      );
    });
    return Response.json({ ok: true, id }, { headers: noStore() });
  }

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: "Choose a recording or transcript file." }, { status: 400, headers: noStore() });
  }
  if (file.size > MAX_FILE_BYTES) {
    return Response.json({ error: "That file is over 20 MB. Paste a recording link instead." }, { status: 400, headers: noStore() });
  }
  if (!isAllowedUpload(file.name, file.type || "")) {
    return Response.json({ error: "Use audio, video, txt, docx, pdf, or vtt." }, { status: 400, headers: noStore() });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  await withTransaction(async (query) => {
    await query(
      `insert into calls (id, salesperson_id, outcome, prospect_name, note, source_type, file_name, file_mime, file_size, status)
       values ($1, $2, $3, $4, $5, 'file', $6, $7, $8, 'uploaded')`,
      [id, auth.person!.id, outcome, prospect, note, file.name.slice(0, 200), file.type || "application/octet-stream", file.size],
    );
    await query("insert into call_files (call_id, bytes) values ($1, $2)", [id, bytes]);
  });
  return Response.json({ ok: true, id }, { headers: noStore() });
}
