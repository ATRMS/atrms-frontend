import type {
  OpeningBalance,
  OpeningBalanceStatus,
} from "@/features/tax-accounts/types"

export const OPENING_BALANCE_STATUS: Record<
  OpeningBalanceStatus,
  {
    label: string
    variant:
      | "secondary"
      | "pending"
      | "info"
      | "success"
      | "destructive"
      | "outline"
  }
> = {
  DRAFT: { label: "Draft", variant: "secondary" },
  SUBMITTED: { label: "Waiting for approval", variant: "pending" },
  RETURNED: { label: "Returned", variant: "info" },
  APPROVED: { label: "Posted to the ledger", variant: "success" },
  REJECTED: { label: "Rejected", variant: "destructive" },
  CANCELLED: { label: "Cancelled", variant: "outline" },
}

/** What the person looking at an opening balance may do with it (TASK-F909, F910). */
export function openingBalanceActions(
  ob: Pick<OpeningBalance, "status" | "createdBy">,
  userId: string | undefined,
  can: { enter: boolean; approve: boolean }
) {
  const isMaker = Boolean(userId && ob.createdBy === userId)
  const open = ob.status === "DRAFT" || ob.status === "RETURNED"
  return {
    isMaker,
    edit: isMaker && can.enter && open,
    submit: isMaker && can.enter && open,
    cancel: isMaker && can.enter && open,
    decide: !isMaker && can.approve && ob.status === "SUBMITTED",
  }
}

/** The Approvals inbox's reference: "Opening balance PIT 2023 LEG/2023". */
export function openingBalanceTitle(
  ob: Pick<OpeningBalance, "taxTypeCode" | "taxYear" | "legacyReference">
) {
  return `Opening balance ${ob.taxTypeCode} ${ob.taxYear} ${ob.legacyReference}`
}
