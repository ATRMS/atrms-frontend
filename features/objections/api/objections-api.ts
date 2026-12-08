import { apiClient } from "@/lib/api/client"
import { apiPaths, type ObjectionAction } from "@/lib/api/endpoints"
import { unwrapApiPayload } from "@/lib/api/envelope"
import { idempotencyHeader } from "@/lib/api/idempotency"
import type {
  IntakeRequest,
  Objection,
  ObjectionListParams,
  Recommendation,
} from "@/features/objections/types"
import type { ApiResponse, Meta } from "@/types/api"

export async function fetchObjections(
  params: ObjectionListParams
): Promise<{ items: Objection[]; meta: Meta }> {
  const body = (
    await apiClient.get<ApiResponse<Objection[]>>(apiPaths.objections.list, {
      params,
    })
  ).data
  return {
    items: unwrapApiPayload(body),
    meta: body.meta ?? { page: params.page, size: params.size, total: 0 },
  }
}

export async function fetchObjection(id: string): Promise<Objection> {
  return unwrapApiPayload(
    (await apiClient.get<ApiResponse<Objection>>(apiPaths.objections.one(id)))
      .data
  )
}

/**
 * `POST /objections` with the operation's `Idempotency-Key` (TASK-F1009): a retry or a double
 * click with the same key returns the first answer instead of taking it in twice.
 */
export async function takeInObjection(
  body: IntakeRequest,
  idempotencyKey: string
): Promise<Objection> {
  return unwrapApiPayload(
    (
      await apiClient.post<ApiResponse<Objection>>(
        apiPaths.objections.list,
        body,
        {
          headers: idempotencyHeader(idempotencyKey),
        }
      )
    ).data
  )
}

/** `POST /objections/{id}/{review|return|reject|resubmit|withdraw}` (TASK-F1010, F1011). */
export async function actOnObjection(
  id: string,
  action: ObjectionAction,
  remarks?: string
): Promise<Objection> {
  return unwrapApiPayload(
    (
      await apiClient.post<ApiResponse<Objection>>(
        apiPaths.objections.action(id, action),
        remarks ? { remarks } : undefined
      )
    ).data
  )
}

/** `POST /objections/{id}/recommendation`: approves level 1 (TASK-F1011). */
export async function recommend(
  id: string,
  recommendation: Recommendation,
  remarks: string
): Promise<Objection> {
  return unwrapApiPayload(
    (
      await apiClient.post<ApiResponse<Objection>>(
        apiPaths.objections.recommendation(id),
        { recommendation, remarks }
      )
    ).data
  )
}

/** `POST /objections/{id}/decide`: accepts the recommendation (TASK-F1012). */
export async function decide(id: string, remarks?: string): Promise<Objection> {
  return unwrapApiPayload(
    (
      await apiClient.post<ApiResponse<Objection>>(
        apiPaths.objections.decide(id),
        remarks ? { remarks } : undefined
      )
    ).data
  )
}
