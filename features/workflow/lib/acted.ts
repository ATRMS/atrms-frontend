import type { WorkflowHistoryItem } from "@/features/workflow/types"

/**
 * Whether this user already acted on the record as an approver. A RETURN doesn't count, so the
 * approver who sent it back may review the resubmission (BA decision W1); SUBMIT and CANCEL are
 * the maker's own actions.
 */
export function hasActedOn(
  history: WorkflowHistoryItem[],
  userId: string | null | undefined
): boolean {
  if (!userId) return false
  return history.some(
    (h) =>
      h.actorId === userId &&
      (h.action === "APPROVE" ||
        h.action === "FINALIZE" ||
        h.action === "REJECT")
  )
}
