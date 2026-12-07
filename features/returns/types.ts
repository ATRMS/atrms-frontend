import type { ReturnStatus } from "@/features/assessment/lib/status-display"
import type { CreditType, DeductionType } from "@/features/tax-calculator/types"
import type { Money } from "@/lib/money"

/** What a return declares (TASK-F1002): the calculator's individual request, with money as Money. */
export interface ReturnParticulars {
  income: { label: string; amount: Money }[]
  deductions: { type: DeductionType; amount: Money }[]
  annualRent: Money | null
  rentEvidence: boolean
  credits: { type: CreditType; amount: Money }[]
}

/** A PIT return, `GET /returns/{id}`. dueDate, late and lateFilingPenalty are set when it is filed. */
export interface TaxReturn {
  id: string
  returnNumber: string
  taxpayerId: string
  taxId: string | null
  taxpayerName: string
  taxYear: number
  status: ReturnStatus
  channel: "OFFICER" | "SELF_SERVICE"
  particulars: ReturnParticulars
  filedOn: string | null
  dueDate: string | null
  late: boolean | null
  lateFilingPenalty: Money | null
  filedBy: string | null
  finalizedBy: string | null
  finalizedAt: string | null
  assessmentId: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

/** What `POST /returns` and `PUT /returns/{id}` send. */
export interface ReturnRequest {
  taxpayerId?: string
  taxYear: number
  particulars: {
    income?: { label: string; amount: string }[]
    deductions?: { type: DeductionType; amount: string }[]
    annualRent?: string
    rentEvidence?: boolean
    credits?: { type: CreditType; amount: string }[]
  }
}

export interface ReturnListParams {
  page: number
  size: number
  taxpayerId?: string
  taxYear?: number
  status?: ReturnStatus
  late?: boolean
}
