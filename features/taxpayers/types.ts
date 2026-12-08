/** Taxpayer shapes shared by every category (Epic 08, TASK-F803). */
import type { TaxAccountBalances } from "@/features/tax-accounts/types"

export type TaxpayerCategory = "INDIVIDUAL" | "CORPORATE" | "STATE_AGENCY"

/** Null until the registration is approved. */
export type TaxpayerStatus = "ACTIVE" | "DORMANT" | "DEREGISTERED"

export type RegistrationStatus =
  | "PENDING"
  | "RETURNED"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"

/** The stored registry check; only a verified one is stored (TASK-F809). */
export interface Verification {
  kind: "NIN" | "CAC"
  result: "VERIFIED"
  /** `stub` until QoreID is connected. */
  provider: string
  checkedAt: string
}

/** `POST /taxpayers/verify`: check a NIN or CAC number before saving (TASK-F809). */
export type VerifyIdentityPayload =
  | {
      kind: "NIN"
      number: string
      firstName: string
      lastName: string
      dateOfBirth?: string
    }
  | { kind: "CAC"; number: string; companyName: string }

export interface VerifyIdentityResult {
  kind: "NIN" | "CAC"
  result: "VERIFIED" | "MISMATCH" | "NOT_FOUND" | "UNAVAILABLE"
  /** The name the registry holds, for a MISMATCH only. */
  registryName: string | null
  /** `stub` until QoreID is connected. */
  provider: string
}

/** `GET /taxpayers`, `GET /taxpayers/{id}`, the lookup, and every registration and status action. */
export interface TaxpayerSummary {
  id: string
  taxId: string | null
  category: TaxpayerCategory
  taxOfficeId: string
  status: TaxpayerStatus | null
  statusReason: string | null
  registeredAt: string | null
  registrationStatus: RegistrationStatus
  instanceId: string | null
  displayName: string
  verification: Verification | null
}

/** The fields every full record (individual, corporate, State Agency) shares. */
export interface TaxpayerRecordBase {
  id: string
  taxId: string | null
  category: TaxpayerCategory
  taxOfficeId: string
  /** Null on taxpayers registered before Epic 08. */
  lgaId: string | null
  language: string
  status: TaxpayerStatus | null
  registeredAt: string | null
  registrationStatus: RegistrationStatus
  instanceId: string | null
}

/**
 * `GET /taxpayers/{id}/tax-account`: opened on approval (TASK-F807). `balances` is null for a user
 * without `tax-account:read` in the taxpayer's office (TASK-F905).
 */
export interface TaxAccount {
  id: string
  openedAt: string
  status: string
  balances: TaxAccountBalances | null
}

/** `GET /taxpayers/{id}/duplicate-overrides`: a phone or email match an officer accepted (TASK-F808). */
export interface DuplicateOverride {
  id: string
  field: "nin" | "cacNumber" | "phone" | "email"
  matchedTaxpayerId: string
  /** Null while the matched registration awaits approval. */
  matchedTaxId: string | null
  reason: string
  acceptedBy: string
  acceptedAt: string
}

/** `GET /taxpayers/{id}/status-history`: one status change, newest first (TASK-F810). */
export interface StatusChange {
  id: string
  fromStatus: TaxpayerStatus
  toStatus: TaxpayerStatus
  reason: string
  effectiveDate: string
  /** A user ID. */
  changedBy: string
  changedAt: string
}

export type VersionSource = "REGISTRATION" | "OFFICER" | "EMPLOYER_NOTICE"

/** `GET /taxpayers/{id}/history`: one version of an approved taxpayer's particulars (TASK-F811). */
export interface TaxpayerVersion {
  version: number
  changedFields: string[]
  effectiveFrom: string
  source: VersionSource
  reportedOn: string | null
  lateNotice: boolean
  remarks: string | null
  recordedBy: string
  recordedAt: string
}

/** `GET /taxpayers/{id}/history/{version}`: the version with its particulars. */
export interface TaxpayerVersionDetail extends TaxpayerVersion {
  particulars: Record<string, unknown>
}

/** Sent with an edit of an approved taxpayer: how the change is versioned (TASK-F811). */
export interface ChangeInfoPayload {
  effectiveFrom?: string
  source?: "OFFICER" | "EMPLOYER_NOTICE"
  reportedOn?: string
  remarks?: string
}

/** `GET /taxpayers/{taxId}/employees`: an approved individual whose employer this is (TASK-F812). */
export interface Employee {
  taxId: string
  name: string
  /** The effective date of the change that linked them, or their approval date. */
  since: string
}
