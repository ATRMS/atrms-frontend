import type { RegistrationStatus } from "@/features/taxpayers/types"
import type { WorkflowHistoryItem } from "@/features/workflow/types"

/** What the registration action bar shows (TASK-F807). */
export type RegistrationBarMode =
  /** Approve, Return…, Reject… */
  | "review"
  /** Edit, Submit again, Cancel registration: the maker of a returned registration */
  | "resubmit"
  /** A note to the maker that someone else must approve it */
  | "maker-waiting"
  /** A note that this approver already acted */
  | "already-acted"
  | "none"

/** The officer who captured it: whoever made the first SUBMIT. */
export function registrationMaker(
  history: WorkflowHistoryItem[]
): string | null {
  return history.find((h) => h.action === "SUBMIT")?.actorId ?? null
}

/**
 * The maker never approves their own registration, and an approver acts once; a RETURN doesn't
 * count as acting, so the supervisor who returned it may approve the resubmission (BA decision W1).
 */
export function registrationBarMode(input: {
  registrationStatus: RegistrationStatus
  meId: string | null
  history: WorkflowHistoryItem[]
  canApprove: boolean
}): RegistrationBarMode {
  const { registrationStatus, meId, history, canApprove } = input
  const isMaker = meId !== null && registrationMaker(history) === meId
  if (registrationStatus === "RETURNED") return isMaker ? "resubmit" : "none"
  if (registrationStatus !== "PENDING") return "none"
  if (isMaker) return "maker-waiting"
  if (!canApprove) return "none"
  const acted = history.some(
    (h) => h.actorId === meId && h.action !== "RETURN" && h.action !== "SUBMIT"
  )
  return acted ? "already-acted" : "review"
}

/** The remarks of the latest return, for the officer fixing the registration. */
export function latestReturnRemarks(
  history: WorkflowHistoryItem[]
): string | null {
  const returns = history.filter((h) => h.action === "RETURN")
  return returns.length ? (returns[returns.length - 1].remarks ?? null) : null
}
