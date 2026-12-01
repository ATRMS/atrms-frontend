import type {
  ChangeInfoPayload,
  TaxpayerRecordBase,
} from "@/features/taxpayers/types"

/**
 * `GET`, `POST` and `PUT` on `/taxpayers/state-agencies` (TASK-F806). The agency's code, name,
 * accounting officer and address are the State Agency directory's, read-only here.
 */
export interface StateAgencyTaxpayer extends TaxpayerRecordBase {
  category: "STATE_AGENCY"
  stateAgencyId: string
  agencyCode: string
  agencyName: string
  accountingOfficer: string | null
  agencyAddress: string | null
}

/** `POST /taxpayers/state-agencies`: a registration awaiting approval. */
export interface RegisterStateAgencyPayload {
  stateAgencyId: string
  taxOfficeId: string
  lgaId: string
  /** The state's default when left out. */
  language?: string
}

/** `PUT /taxpayers/state-agencies/{id}`: only the fields sent change; the agency itself never does. */
export type UpdateStateAgencyTaxpayerPayload = Partial<
  Omit<RegisterStateAgencyPayload, "stateAgencyId">
> &
  ChangeInfoPayload
