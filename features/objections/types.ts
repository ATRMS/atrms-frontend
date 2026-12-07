import type { ObjectionStatus } from "@/features/assessment/lib/status-display"

export type ObjectionType =
  | "AMOUNT_OF_INCOME"
  | "DEDUCTIONS_OR_RELIEFS"
  | "BASIS_OF_ASSESSMENT"
  | "NOT_LIABLE"
  | "COMPUTATION_ERROR"
  | "OTHER"

export type Recommendation = "UPHOLD" | "REVISE" | "DISMISS"

/** `GET /objections/{id}` (TASK-F1010). */
export interface Objection {
  id: string
  objectionNumber: string
  assessmentId: string
  assessmentNumber: string
  taxpayerId: string
  taxId: string | null
  taxpayerName: string
  channel: "WALK_IN" | "SELF_SERVICE"
  type: ObjectionType
  grounds: string
  submittedOn: string
  status: ObjectionStatus
  instanceId: string | null
  intakeBy: string
  reviewOfficerId: string | null
  reviewOfficerName: string | null
  recommendation: Recommendation | null
  reviewRemarks: string | null
  revisedAssessmentId: string | null
  decisionLetterDocumentId: string | null
  decidedAt: string | null
  createdAt: string
  updatedAt: string
}

/** `POST /objections` (TASK-F1009): `id` is the one the files were uploaded against. */
export interface IntakeRequest {
  id: string
  assessmentId: string
  type: ObjectionType
  grounds: string
  submittedOn: string
  attachmentIds: string[]
}

export interface ObjectionListParams {
  page: number
  size: number
  assessmentId?: string
  taxpayerId?: string
  status?: ObjectionStatus
}
