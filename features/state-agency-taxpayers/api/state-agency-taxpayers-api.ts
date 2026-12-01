import { apiClient } from "@/lib/api/client"
import { apiPaths } from "@/lib/api/endpoints"
import { unwrapApiPayload } from "@/lib/api/envelope"
import type {
  RegisterStateAgencyPayload,
  StateAgencyTaxpayer,
  UpdateStateAgencyTaxpayerPayload,
} from "@/features/state-agency-taxpayers/types"
import type {
  ApiListParams,
  ApiResponse,
  PaginatedListResponse,
} from "@/types/api"

/** `GET /taxpayers/state-agencies`: approved and pending alike, by agency name; no filters. */
export async function fetchStateAgencyTaxpayers(
  params: ApiListParams
): Promise<PaginatedListResponse<StateAgencyTaxpayer>> {
  const res = await apiClient.get<PaginatedListResponse<StateAgencyTaxpayer>>(
    apiPaths.taxpayers.stateAgencies,
    { params: { page: params.page, size: params.size } }
  )
  return res.data
}

/** Captures a registration; it waits for a Registration Supervisor's approval. */
export async function registerStateAgencyTaxpayer(
  payload: RegisterStateAgencyPayload
): Promise<StateAgencyTaxpayer> {
  const res = await apiClient.post<ApiResponse<StateAgencyTaxpayer>>(
    apiPaths.taxpayers.stateAgencies,
    payload
  )
  return unwrapApiPayload(res.data)
}

export async function fetchStateAgencyTaxpayer(
  id: string
): Promise<StateAgencyTaxpayer> {
  const res = await apiClient.get<ApiResponse<StateAgencyTaxpayer>>(
    apiPaths.taxpayers.stateAgency(id)
  )
  return unwrapApiPayload(res.data)
}

export async function updateStateAgencyTaxpayer(
  id: string,
  payload: UpdateStateAgencyTaxpayerPayload
): Promise<StateAgencyTaxpayer> {
  const res = await apiClient.put<ApiResponse<StateAgencyTaxpayer>>(
    apiPaths.taxpayers.stateAgency(id),
    payload
  )
  return unwrapApiPayload(res.data)
}
