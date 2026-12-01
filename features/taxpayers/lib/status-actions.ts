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
