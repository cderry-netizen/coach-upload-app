import { randomUUID } from "node:crypto";
import { isCoach, noStore, requirePersonRequest } from "@/lib/auth";
import { listCalls, publicCall } from "@/lib/calls";
import { withTransaction } from "@/lib/db";
import { MAX_FILE_BYTES } from "@/lib/limits";
import {
  canonicalVoiceMime,
  isAllowedUpload,
  optionalNeitherDetail,
  optionalNextStep,
  optionalNote,
  optionalProspect,
  parseHttpUrl,
  parseNeitherReason,
  parseOutcome,
  voiceNoteFileName,
} from "@/lib/validate";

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
  const nextStep = outcome === "next_step" ? optionalNextStep(form.get("next_step")) : null;
  if (outcome === "next_step" && !nextStep) {
    return Response.json({ error: "Say what the next step is." }, { status: 400, headers: noStore() });
  }
  const neitherReason = outcome === "neither" ? parseNeitherReason(form.get("neither_reason")) : null;
  const neitherDetail = outcome === "neither" ? optionalNeitherDetail(form.get("neither_detail")) : null;
  if (outcome === "neither" && (!neitherReason || !neitherDetail)) {
    return Response.json({ error: "Pick what went wrong and say what happened." }, { status: 400, headers: noStore() });
  }
  const modeRaw = form.get("mode");
  const mode = modeRaw === "link" || modeRaw === "voice" ? modeRaw : "file";
  const id = randomUUID();

  if (mode === "link") {
    const link = parseHttpUrl(form.get("link"));
    if (!link) {
      return Response.json({ error: "Paste a valid http or https recording link." }, { status: 400, headers: noStore() });
    }
    await withTransaction(async (query) => {
      await query(
        `insert into calls (id, salesperson_id, outcome, prospect_name, note, next_step, neither_reason, neither_detail, source_type, link_url, status)
         values ($1, $2, $3, $4, $5, $6, $7, $8, 'link', $9, 'uploaded')`,
        [id, auth.person!.id, outcome, prospect, note, nextStep, neitherReason, neitherDetail, link],
      );
    });
    return Response.json({ ok: true, id }, { headers: noStore() });
  }

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return Response.json(
      { error: mode === "voice" ? "Record a voice note before submitting." : "Choose a recording or transcript file." },
      { status: 400, headers: noStore() },
    );
  }
  if (file.size > MAX_FILE_BYTES) {
    return Response.json(
      {
        error:
          mode === "voice"
            ? "That voice note is over 20 MB. Record a shorter note, or paste a recording link."
            : "That file is over 20 MB. Paste a recording link instead.",
      },
      { status: 400, headers: noStore() },
    );
  }
  const voiceMime = mode === "voice" ? canonicalVoiceMime(file.name, file.type || "") : null;
  if (mode === "voice") {
    if (!voiceMime) {
      return Response.json({ error: "That voice note could not be saved. Record it again." }, { status: 400, headers: noStore() });
    }
  } else if (!isAllowedUpload(file.name, file.type || "")) {
    return Response.json({ error: "Use audio, video, txt, docx, pdf, or vtt." }, { status: 400, headers: noStore() });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const fileName = mode === "voice" ? voiceNoteFileName(voiceMime ?? "") : file.name.slice(0, 200);
  const fileMime = voiceMime ?? (file.type || "application/octet-stream");
  const sourceType = mode === "voice" ? "voice" : "file";
  await withTransaction(async (query) => {
    await query(
      `insert into calls (id, salesperson_id, outcome, prospect_name, note, next_step, neither_reason, neither_detail, source_type, file_name, file_mime, file_size, status)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'uploaded')`,
      [id, auth.person!.id, outcome, prospect, note, nextStep, neitherReason, neitherDetail, sourceType, fileName, fileMime, file.size],
    );
    await query("insert into call_files (call_id, bytes) values ($1, $2)", [id, bytes]);
  });
  return Response.json({ ok: true, id }, { headers: noStore() });
}
