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
