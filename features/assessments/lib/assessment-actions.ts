import type { AssessmentAction } from "@/lib/api/endpoints"
import type { Assessment } from "@/features/assessments/types"

/** Best of judgement and Jeopardy go through a third, senior level (BR-13). */
export function isSpecial(type: Assessment["type"]): boolean {
  return type === "BEST_OF_JUDGEMENT" || type === "JEOPARDY"
}

export type Can = {
  create: boolean
  review: boolean
  approve: boolean
  approveSpecial: boolean
}

/**
 * The buttons the person looking at an assessment gets (TASK-F1007). The backend has the last word:
 * a checker who already approved a level is refused, and the page shows its message.
 */
export function assessmentActions(
  a: Pick<Assessment, "status" | "type" | "makerId">,
  userId: string | undefined,
  can: Can
) {
  const unassigned = a.makerId === null && a.type === "REVISED"
  const isMaker = Boolean(userId && a.makerId === userId)
  const open = a.status === "DRAFT" || a.status === "RETURNED"
  const maker = can.create && open && (isMaker || unassigned)
  const special = isSpecial(a.type)
  const checker: { action: AssessmentAction; label: string } | null = isMaker
    ? null
    : a.status === "SUBMITTED" && can.review
      ? { action: "approve", label: "Approve" }
      : a.status === "APPROVED_L1" && can.approve
        ? special
          ? { action: "approve", label: "Approve" }
          : { action: "finalize", label: "Finalize" }
        : a.status === "APPROVED_L2" && special && can.approveSpecial
          ? { action: "finalize", label: "Finalize" }
          : null
  return {
    isMaker,
    unassigned,
    edit: maker,
    submit: maker,
    cancel: maker && isMaker && a.type !== "REVISED",
    checker,
    returnOrReject: checker !== null,
    reject: checker !== null && a.type !== "REVISED",
  }
}

/** The levels a record goes through, for the levels bar. */
export function levelsOf(type: Assessment["type"]): string[] {
  return isSpecial(type)
    ? ["Reviewed", "Approved", "Finalize (senior approver)"]
    : ["Reviewed", "Approve and finalize"]
}

/** How far it has come: 0 before review, then one per level approved. */
export function levelsDone(status: Assessment["status"]): number {
  switch (status) {
    case "APPROVED_L1":
      return 1
    case "APPROVED_L2":
      return 2
    case "FINALIZED":
    case "WITHDRAWN":
      return 3
    default:
      return 0
  }
}
