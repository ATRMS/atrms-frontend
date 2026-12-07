import type { AssessmentStatus } from "@/features/assessment/lib/status-display"
import type {
  CreditType,
  DeductionType,
  IndividualResult,
} from "@/features/tax-calculator/types"
import type { Money } from "@/lib/money"

export type AssessmentType =
  | "PIT_RETURN"
  | "BEST_OF_JUDGEMENT"
  | "ADDITIONAL"
  | "JEOPARDY"
  | "REVISED"

/** Where a credit comes from: typed by hand, a return, an earlier assessment, or a later epic's source. */
export type CreditSource = "MANUAL" | "RETURN" | "ASSESSMENT" | string

export interface AssessmentCredit {
  type: CreditType
  amount: Money
  source: CreditSource
  sourceId: string | null
  evidenceAttachmentId: string | null
}

/** The tabs (TASK-F1006). */
export interface AssessmentInputs {
  incomes: { label: string; amount: Money }[]
  deductions: { type: DeductionType; amount: Money }[]
  annualRent: Money | null
  rentEvidence: boolean
  adjustments: { label: string; amount: Money; reason: string | null }[]
  levies: { label: string; amount: Money }[]
  penalties: { label: string; amount: Money }[]
  interest: Money | null
  arrears: Money | null
  credits: AssessmentCredit[]
}

/** `GET /assessments/{id}`. The computation has the calculator's individual result shape. */
export interface Assessment {
  id: string
  assessmentNumber: string
  paymentReference: string
  taxpayerId: string
  taxId: string | null
  taxpayerName: string
  taxAccountId: string
  taxTypeId: string
  taxYear: number
  type: AssessmentType
  originalAssessmentId: string | null
  returnId: string | null
  objectionId: string | null
  objectionNumber: string | null
  filingDate: string | null
  fileNumber: string | null
  remarks: string | null
  basis: string | null
  inputs: AssessmentInputs
  computation: IndividualResult & {
    adjustments?: { label: string; amount: Money }[]
    totalAdjustments?: Money
  }
  amountPayable: Money
  status: AssessmentStatus
  instanceId: string | null
  finalizedAt: string | null
  servedOn: string | null
  dueDate: string | null
  objectionDeadline: string | null
  noaDocumentId: string | null
  ledgerEntryId: string | null
  replacedByAssessmentId: string | null
  createdBy: string
  /** Null for a revised assessment nobody has taken from the queue yet. */
  makerId: string | null
  createdAt: string
  updatedAt: string
}

export interface AssessmentListParams {
  page: number
  size: number
  taxpayerId?: string
  taxYear?: number
  type?: AssessmentType
  status?: AssessmentStatus
  unassigned?: boolean
}

/** What `PUT /assessments/{id}` and the `inputs` of `POST /assessments` send. */
export interface InputsRequest {
  incomes?: { label: string; amount: string }[]
  deductions?: { type: DeductionType; amount: string }[]
  annualRent?: string
  rentEvidence?: boolean
  adjustments?: { label: string; amount: string; reason?: string }[]
  levies?: { label: string; amount: string }[]
  penalties?: { label: string; amount: string }[]
  interest?: string
  arrears?: string
  credits?: {
    type: CreditType
    amount: string
    source?: string
    sourceId?: string
    evidenceAttachmentId?: string
  }[]
}

export interface ChangesRequest {
  filingDate?: string
  fileNumber?: string
  remarks?: string
  basis?: string
  inputs: InputsRequest
}

export interface DraftRequest extends ChangesRequest {
  taxpayerId: string
  taxYear: number
  type: Exclude<AssessmentType, "PIT_RETURN" | "REVISED">
  originalAssessmentId?: string
}

/** A generated document: the Notice of Assessment (TASK-F1008). */
export interface NoticeDocument {
  id: string
  kind: "NOTICE_OF_ASSESSMENT"
  ownerType: "ASSESSMENT"
  ownerId: string
  version: number
  fileName: string
  verificationCode: string
  language: string
  details: Record<string, unknown>
  checksum: string
  createdBy: string
  createdAt: string
  downloadPath: string
}
