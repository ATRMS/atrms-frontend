import type { ApiError } from "@/types/api"
import type { TaxpayerStatus } from "@/features/taxpayers/types"
import type { StatusAction } from "@/lib/api/endpoints"

export interface StatusActionOption {
  action: StatusAction
  label: string
  from: TaxpayerStatus[]
  destructive?: boolean
}

/** The three status actions and the statuses each moves from (TASK-F810). */
export const STATUS_ACTIONS: StatusActionOption[] = [
  { action: "mark-dormant", label: "Mark dormant", from: ["ACTIVE"] },
  {
    action: "reactivate",
    label: "Reactivate",
    from: ["DORMANT", "DEREGISTERED"],
  },
  {
    action: "deregister",
    label: "Deregister",
    from: ["ACTIVE", "DORMANT"],
    destructive: true,
  },
]

/** The status actions this status allows; none before approval. */
export function statusActionsFor(
  status: TaxpayerStatus | null
): StatusActionOption[] {
  return status ? STATUS_ACTIONS.filter((a) => a.from.includes(status)) : []
}

/** Where a refused status action's error goes (TASK-F810). */
export type StatusActionError =
  | { at: "reason" | "effectiveDate"; message: string }
  | { at: "dialog"; message: string }
  /** Someone else changed the status first: close, say so, and refetch. */
  | { at: "stale"; message: string }

export function statusActionError(err: ApiError): StatusActionError {
  if (err.messageKey === "taxpayer.status.transition-invalid") {
    return {
      at: "stale",
      message: "Someone else changed the status. Reloading.",
    }
  }
  if (err.messageKey === "taxpayer.status.effective-date-future") {
    return { at: "effectiveDate", message: err.message }
  }
  const field = err.fieldErrors?.find(
    (f) => f.field === "reason" || f.field === "effectiveDate"
  )
  if (field) {
    return {
      at: field.field as "reason" | "effectiveDate",
      message: field.message,
    }
  }
  return { at: "dialog", message: err.message }
}
