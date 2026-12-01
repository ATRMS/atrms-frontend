import { apiClient, normaliseError } from "@/lib/api/client"
import { apiPaths } from "@/lib/api/endpoints"
import { unwrapApiPayload } from "@/lib/api/envelope"
import {
  taxpayersListRequestParams,
  type TaxpayersListParams,
} from "@/features/taxpayers/lib/list-params"
import type {
  DuplicateOverride,
  Employee,
  StatusChange,
  TaxAccount,
  TaxpayerCategory,
  TaxpayerSummary,
  TaxpayerVersion,
  TaxpayerVersionDetail,
  VerifyIdentityPayload,
  VerifyIdentityResult,
} from "@/features/taxpayers/types"
import type { ApiResponse, PaginatedListResponse } from "@/types/api"

export type { TaxpayersListParams }

/** `GET /taxpayers`: one list for every category. */
export async function fetchTaxpayers(
  params: TaxpayersListParams
): Promise<PaginatedListResponse<TaxpayerSummary>> {
  const res = await apiClient.get<PaginatedListResponse<TaxpayerSummary>>(
    apiPaths.taxpayers.collection,
    { params: taxpayersListRequestParams(params) }
  )
  return res.data
}

/** A list fetcher fixed to one category, for the category tabs. */
export function taxpayersOfCategory(category: TaxpayerCategory) {
  return (params: TaxpayersListParams) =>
    fetchTaxpayers({ ...params, category })
}

/**
 * The Registrations tab: registrations not yet approved, of one registration status
 * (awaiting approval when the filter is left at its default).
 */
export function fetchRegistrations(params: TaxpayersListParams) {
  return fetchTaxpayers({
    ...params,
    registrationStatus: params.registrationStatus || "PENDING",
  })
}

export async function fetchTaxpayerSummary(
  id: string
): Promise<TaxpayerSummary> {
  const res = await apiClient.get<ApiResponse<TaxpayerSummary>>(
    apiPaths.taxpayers.summary(id)
  )
  return unwrapApiPayload(res.data)
}

/** `GET /taxpayers/lookup?taxId=`; null when no taxpayer has this Tax ID. */
export async function fetchTaxpayerByTaxId(
  taxId: string
): Promise<TaxpayerSummary | null> {
  try {
    const res = await apiClient.get<ApiResponse<TaxpayerSummary>>(
      apiPaths.taxpayers.lookup,
      { params: { taxId } }
    )
    return unwrapApiPayload(res.data)
  } catch (e) {
    if (normaliseError(e).status === 404) return null
    throw e
  }
}

/** Only an approved taxpayer has one; before approval it is 404. */
export async function fetchTaxAccount(id: string): Promise<TaxAccount> {
  const res = await apiClient.get<ApiResponse<TaxAccount>>(
    apiPaths.taxpayers.taxAccount(id)
  )
  return unwrapApiPayload(res.data)
}

/** The phone or email matches accepted with a reason; unpaged. */
export async function fetchDuplicateOverrides(
  id: string
): Promise<DuplicateOverride[]> {
  const res = await apiClient.get<ApiResponse<DuplicateOverride[]>>(
    apiPaths.taxpayers.duplicateOverrides(id)
  )
  return unwrapApiPayload(res.data)
}

/** Checks a NIN or CAC number with the registry; always 200 with the result. */
export async function verifyIdentity(
  payload: VerifyIdentityPayload
): Promise<VerifyIdentityResult> {
  const res = await apiClient.post<ApiResponse<VerifyIdentityResult>>(
    apiPaths.taxpayers.verify,
    payload
  )
  return unwrapApiPayload(res.data)
}

/** A taxpayer's status changes, newest first. */
export async function fetchStatusHistory(
  id: string,
  page: number,
  size: number
): Promise<PaginatedListResponse<StatusChange>> {
  const res = await apiClient.get<PaginatedListResponse<StatusChange>>(
    apiPaths.taxpayers.statusHistory(id),
    { params: { page, size } }
  )
  return res.data
}

/** An approved taxpayer's versions of its particulars, newest first. */
export async function fetchVersions(
  id: string,
  page: number,
  size: number
): Promise<PaginatedListResponse<TaxpayerVersion>> {
  const res = await apiClient.get<PaginatedListResponse<TaxpayerVersion>>(
    apiPaths.taxpayers.history(id),
    { params: { page, size } }
  )
  return res.data
}

/** One version in full, with its particulars. */
export async function fetchVersion(
  id: string,
  version: number
): Promise<TaxpayerVersionDetail> {
  const res = await apiClient.get<ApiResponse<TaxpayerVersionDetail>>(
    apiPaths.taxpayers.version(id, version)
  )
  return unwrapApiPayload(res.data)
}

/** The approved individuals who name this employer; the path takes the employer's Tax ID. */
export async function fetchEmployees(
  employerTaxId: string,
  page: number,
  size: number
): Promise<PaginatedListResponse<Employee>> {
  const res = await apiClient.get<PaginatedListResponse<Employee>>(
    apiPaths.taxpayers.employees(employerTaxId),
    { params: { page, size } }
  )
  return res.data
}
