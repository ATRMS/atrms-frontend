/** Taxpayer shapes shared by every category (Epic 08, TASK-F803). */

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

/** `GET /taxpayers/{id}/tax-account`: opened on approval; no balance until Epic 09 (TASK-F807). */
export interface TaxAccount {
  id: string
  openedAt: string
  status: string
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
