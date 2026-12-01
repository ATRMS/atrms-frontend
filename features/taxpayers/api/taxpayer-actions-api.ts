import { apiClient } from "@/lib/api/client"
import {
  apiPaths,
  type RegistrationAction,
  type StatusAction,
} from "@/lib/api/endpoints"
import { unwrapApiPayload } from "@/lib/api/envelope"
import type { TaxpayerSummary } from "@/features/taxpayers/types"
import type { ApiResponse } from "@/types/api"

/** Approve (`finalize`), return, reject, resubmit (`submit`) or cancel a registration (TASK-F807). */
export async function runRegistrationAction(
  id: string,
  action: RegistrationAction,
  remarks?: string
): Promise<TaxpayerSummary> {
  const res = await apiClient.post<ApiResponse<TaxpayerSummary>>(
    apiPaths.taxpayers.registrationAction(id, action),
    remarks ? { remarks } : {}
  )
  return unwrapApiPayload(res.data)
}

/** Mark dormant, reactivate or deregister, with a reason and the date it applies from (TASK-F810). */
export async function runStatusAction(
  id: string,
  action: StatusAction,
  body: { reason: string; effectiveDate: string }
): Promise<TaxpayerSummary> {
  const res = await apiClient.post<ApiResponse<TaxpayerSummary>>(
    apiPaths.taxpayers.statusAction(id, action),
    body
  )
  return unwrapApiPayload(res.data)
}
