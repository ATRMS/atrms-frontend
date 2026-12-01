import type {
  ChangeInfoPayload,
  TaxpayerRecordBase,
} from "@/features/taxpayers/types"

export type IndividualGender = "MALE" | "FEMALE" | "OTHER"

export type IndividualMaritalStatus =
  | "SINGLE"
  | "MARRIED"
  | "DIVORCED"
  | "WIDOWED"

/** An individual's employer, by Tax ID (TASK-F812). */
export interface EmployerRef {
  taxId: string
  name: string
}

/** `GET`, `POST` and `PATCH` on `/taxpayers/individuals`. */
export interface IndividualTaxpayer extends TaxpayerRecordBase {
  category: "INDIVIDUAL"
  firstName: string
  middleName: string | null
  lastName: string
  dateOfBirth: string | null
  gender: IndividualGender | null
  maritalStatus: IndividualMaritalStatus | null
  nationality: string | null
  nin: string | null
  bvn: string | null
  phone: string | null
  email: string | null
  address: string | null
  lgaOfOrigin: string | null
  stateOfOrigin: string | null
  professionId: string | null
  employer: EmployerRef | null
  /** A decimal string, "3600000.00". */
  annualIncome: string | null
}

/** `POST /taxpayers/individuals`: a registration awaiting approval; no Tax ID is sent. */
export interface RegisterIndividualPayload {
  taxOfficeId: string
  lgaId: string
  language?: string
  firstName: string
  middleName?: string
  lastName: string
  dateOfBirth?: string
  gender?: IndividualGender
  maritalStatus?: IndividualMaritalStatus
  nationality?: string
  nin: string
  bvn?: string
  phone: string
  email?: string
  address: string
  lgaOfOrigin?: string
  stateOfOrigin?: string
  professionId: string
  employerTaxId?: string
  annualIncome?: string
  duplicateOverride?: { reason: string }
}

/**
 * `PATCH /taxpayers/individuals/{id}`: only the fields sent change; a missing field keeps its
 * value. An empty `employerTaxId` removes the employer.
 */
export type UpdateIndividualTaxpayerPayload = Partial<
  Omit<RegisterIndividualPayload, "duplicateOverride">
> & { duplicateOverride?: { reason: string } } & ChangeInfoPayload
