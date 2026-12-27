import { neitherReasonLabel } from "@/lib/neither";

export function CallOutcomeNotes({
  nextStep,
  neitherReason,
  neitherDetail,
}: {
  nextStep: string | null;
  neitherReason: string | null;
  neitherDetail: string | null;
}) {
  const reason = neitherReasonLabel(neitherReason);
  if (!nextStep && !reason && !neitherDetail) return null;
  return (
    <>
      {nextStep ? <p>Next step: {nextStep}</p> : null}
      {reason || neitherDetail ? (
        <p>
          {reason ? `What went wrong: ${reason}` : "What went wrong"}
          {neitherDetail ? `. ${neitherDetail}` : ""}
        </p>
      ) : null}
    </>
  );
}
