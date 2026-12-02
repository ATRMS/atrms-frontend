import type {
  ChangeInfoPayload,
  TaxpayerRecordBase,
} from "@/features/taxpayers/types"

/** The backend's company types (TASK-F805). */
export type CorporateCompanyType =
  | "LLC"
  | "PLC"
  | "PARTNERSHIP"
  | "SOLE_PROPRIETORSHIP"
  | "NGO"
  | "GOVERNMENT"

export interface Director {
  /** Set by the server; never sent back. */
  id?: string
  fullName: string
  position: string
  nin: string | null
  phone: string | null
  email: string | null
  appointedOn: string | null
}

/** `GET`, `POST` and `PATCH` on `/taxpayers/corporates`. */
export interface CorporateTaxpayer extends TaxpayerRecordBase {
  category: "CORPORATE"
  companyName: string
  /** The CAC RC number (was `regNumber`). */
  cacNumber: string | null
  businessRegistrationNumber: string | null
  dateOfIncorporation: string | null
  companyType: CorporateCompanyType | null
  businessLineId: string | null
  /** The business line's sector, set by the server. */
  sectorId: string | null
  phone: string | null
  email: string | null
  registeredAddress: string | null
  operatingAddress: string | null
  contactName: string | null
  contactPhone: string | null
  contactEmail: string | null
  /** A decimal string. */
  annualTurnover: string | null
  employeeCount: number | null
  directors: Director[]
}

export interface DirectorPayload {
  fullName: string
  position: string
  nin?: string
  phone?: string
  email?: string
  appointedOn?: string
}

/** `POST /taxpayers/corporates`: a registration awaiting approval; no Tax ID is sent. */
export interface RegisterCorporatePayload {
  taxOfficeId: string
  lgaId: string
  language?: string
  companyName: string
  cacNumber: string
  businessRegistrationNumber?: string
  dateOfIncorporation?: string
  companyType?: CorporateCompanyType
  businessLineId: string
  phone?: string
  email?: string
  registeredAddress: string
  operatingAddress?: string
  contactName: string
  contactPhone: string
  contactEmail?: string
  annualTurnover?: string
  employeeCount?: number
  /** At least one. */
  directors: DirectorPayload[]
  duplicateOverride?: { reason: string }
}

/**
 * `PATCH /taxpayers/corporates/{id}`: only the fields sent change. `directors`, when sent,
 * replaces the whole list.
 */
export type UpdateCorporateTaxpayerPayload = Partial<RegisterCorporatePayload> &
  ChangeInfoPayload
