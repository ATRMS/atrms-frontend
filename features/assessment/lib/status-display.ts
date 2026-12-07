/** How the Epic 10 records' statuses and types read on every screen (TASK-F1000). */

export type BadgeVariant =
  | "secondary"
  | "pending"
  | "info"
  | "success"
  | "destructive"
  | "outline"

export type StatusLook = { label: string; variant: BadgeVariant }

export type ReturnStatus = "DRAFT" | "SUBMITTED" | "FINALIZED" | "CANCELLED"

export type AssessmentStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED_L1"
  | "APPROVED_L2"
  | "FINALIZED"
  | "RETURNED"
  | "REJECTED"
  | "CANCELLED"
  | "WITHDRAWN"

export type ObjectionStatus =
  | "RECEIVED"
  | "UNDER_REVIEW"
  | "RECOMMENDED"
  | "UPHELD"
  | "REVISED"
  | "DISMISSED"
  | "RETURNED"
  | "REJECTED"
  | "WITHDRAWN_BY_TAXPAYER"

export const RETURN_STATUS: Record<ReturnStatus, StatusLook> = {
  DRAFT: { label: "Draft", variant: "secondary" },
  SUBMITTED: { label: "Waiting to be accepted", variant: "pending" },
  FINALIZED: { label: "Accepted", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "outline" },
}

export const ASSESSMENT_STATUS: Record<AssessmentStatus, StatusLook> = {
  DRAFT: { label: "Draft", variant: "secondary" },
  SUBMITTED: { label: "Submitted", variant: "info" },
  APPROVED_L1: { label: "Reviewed", variant: "info" },
  APPROVED_L2: { label: "Approved, level 2", variant: "info" },
  FINALIZED: { label: "Finalized", variant: "success" },
  RETURNED: { label: "Returned", variant: "pending" },
  REJECTED: { label: "Rejected", variant: "destructive" },
  CANCELLED: { label: "Cancelled", variant: "outline" },
  WITHDRAWN: { label: "Withdrawn", variant: "outline" },
}

export const OBJECTION_STATUS: Record<ObjectionStatus, StatusLook> = {
  RECEIVED: { label: "Received", variant: "info" },
  UNDER_REVIEW: { label: "Under review", variant: "info" },
  RECOMMENDED: { label: "Recommended", variant: "info" },
  UPHELD: { label: "Upheld", variant: "success" },
  REVISED: { label: "Revised", variant: "success" },
  DISMISSED: { label: "Dismissed", variant: "secondary" },
  RETURNED: { label: "Returned", variant: "pending" },
  REJECTED: { label: "Rejected", variant: "destructive" },
  WITHDRAWN_BY_TAXPAYER: {
    label: "Withdrawn by the taxpayer",
    variant: "outline",
  },
}

export const ASSESSMENT_TYPE: Record<string, string> = {
  PIT_RETURN: "PIT return",
  BEST_OF_JUDGEMENT: "Best of judgement",
  ADDITIONAL: "Additional",
  JEOPARDY: "Jeopardy",
  REVISED: "Revised",
}

export const OBJECTION_TYPE: Record<string, string> = {
  AMOUNT_OF_INCOME: "Amount of income",
  DEDUCTIONS_OR_RELIEFS: "Deductions or reliefs",
  BASIS_OF_ASSESSMENT: "Basis of assessment",
  NOT_LIABLE: "Not liable",
  COMPUTATION_ERROR: "Computation error",
  OTHER: "Other",
}

/** A status the code doesn't know yet still shows, as itself. */
export function statusLook<S extends string>(
  table: Record<S, StatusLook>,
  status: string
): StatusLook {
  return (
    (table as Record<string, StatusLook>)[status] ?? {
      label: status,
      variant: "outline",
    }
  )
}
