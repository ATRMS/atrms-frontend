import { apiClient } from "@/lib/api/client"
import { apiPaths } from "@/lib/api/endpoints"
import { unwrapApiPayload } from "@/lib/api/envelope"
import type {
  CorporateTaxpayer,
  RegisterCorporatePayload,
  UpdateCorporateTaxpayerPayload,
} from "@/features/corporate-taxpayers/types"
import type { ApiResponse } from "@/types/api"

/** Captures a registration; it waits for a Registration Supervisor's approval. */
export async function registerCorporateTaxpayer(
  payload: RegisterCorporatePayload
): Promise<CorporateTaxpayer> {
  const res = await apiClient.post<ApiResponse<CorporateTaxpayer>>(
    apiPaths.taxpayers.corporates,
    payload
  )
  return unwrapApiPayload(res.data)
}

export async function fetchCorporateTaxpayer(
  id: string
): Promise<CorporateTaxpayer> {
  const res = await apiClient.get<ApiResponse<CorporateTaxpayer>>(
    apiPaths.taxpayers.corporate(id)
  )
  return unwrapApiPayload(res.data)
}

export async function updateCorporateTaxpayer(
  id: string,
  payload: UpdateCorporateTaxpayerPayload
): Promise<CorporateTaxpayer> {
  const res = await apiClient.patch<ApiResponse<CorporateTaxpayer>>(
    apiPaths.taxpayers.corporate(id),
    payload
  )
  return unwrapApiPayload(res.data)
}
