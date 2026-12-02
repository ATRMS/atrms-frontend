import {
  describeDuplicates,
  duplicateMatches,
} from "@/features/taxpayers/lib/taxpayer-errors"
import type { RegistrationStatus } from "@/features/taxpayers/types"
import type { WorkflowHistoryItem } from "@/features/workflow/types"
import type { RegistrationAction } from "@/lib/api/endpoints"
import { ApiErrorCodes } from "@/lib/api/error-codes"
import type { ApiError } from "@/types/api"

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

/** What a refused registration action shows, and whether the bar should go (TASK-F807). */
export interface RegistrationActionRefusal {
  message: string
  /** The user can't act on registrations of this office: the buttons are hidden. */
  hideBar: boolean
}

export function registrationActionError(
  err: ApiError,
  action: RegistrationAction
): RegistrationActionRefusal {
  const show = (message: string, hideBar = false) => ({ message, hideBar })
  if (err.code === ApiErrorCodes.workflowPermissionRequired) {
    return show("You can't approve registrations for this office.", true)
  }
  if (err.code === ApiErrorCodes.workflowNotTheMaker) {
    return show("Only the officer who captured this registration can do this.")
  }
  if (err.messageKey === "taxpayer.registration.not-open") {
    return show("This registration was already decided.")
  }
  if (action === "finalize" && err.messageKey === "error.data.duplicate") {
    return show(
      "Another registration with the same details was approved first."
    )
  }
  const matches = duplicateMatches(err)
  if (matches) return show(describeDuplicates(matches))
  return show(err.message)
}

/** The toast after an action; an approval names the Tax ID it issued. */
export function registrationActionSuccess(
  action: RegistrationAction,
  taxId: string | null
): string {
  switch (action) {
    case "finalize":
      return taxId
        ? `Approved. Tax ID ${taxId} issued.`
        : "Approved. The Tax ID is issued."
    case "return":
      return "Returned to the officer who captured it."
    case "reject":
      return "Registration rejected."
    case "submit":
      return "Submitted again for approval."
    case "cancel":
      return "Registration cancelled."
  }
}
