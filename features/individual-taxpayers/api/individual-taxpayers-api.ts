import { apiClient } from "@/lib/api/client"
import { apiPaths } from "@/lib/api/endpoints"
import { unwrapApiPayload } from "@/lib/api/envelope"
import type {
  IndividualTaxpayer,
  RegisterIndividualPayload,
  UpdateIndividualTaxpayerPayload,
} from "@/features/individual-taxpayers/types"
import type { ApiResponse } from "@/types/api"

/** Captures a registration; it waits for a Registration Supervisor's approval. */
export async function registerIndividualTaxpayer(
  payload: RegisterIndividualPayload
): Promise<IndividualTaxpayer> {
  const res = await apiClient.post<ApiResponse<IndividualTaxpayer>>(
    apiPaths.taxpayers.individuals,
    payload
  )
  return unwrapApiPayload(res.data)
}

export async function fetchIndividualTaxpayer(
  id: string
): Promise<IndividualTaxpayer> {
  const res = await apiClient.get<ApiResponse<IndividualTaxpayer>>(
    apiPaths.taxpayers.individual(id)
  )
  return unwrapApiPayload(res.data)
}

export async function updateIndividualTaxpayer(
  id: string,
  payload: UpdateIndividualTaxpayerPayload
): Promise<IndividualTaxpayer> {
  const res = await apiClient.patch<ApiResponse<IndividualTaxpayer>>(
    apiPaths.taxpayers.individual(id),
    payload
  )
  return unwrapApiPayload(res.data)
}
