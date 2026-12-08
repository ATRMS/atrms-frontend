import { apiClient } from "@/lib/api/client"
import { apiPaths, type ReturnAction } from "@/lib/api/endpoints"
import { unwrapApiPayload } from "@/lib/api/envelope"
import type {
  ReturnListParams,
  ReturnRequest,
  TaxReturn,
} from "@/features/returns/types"
import type { ApiResponse, Meta } from "@/types/api"

/** `GET /returns`: returns in the user's offices, newest tax year first (TASK-F1001). */
export async function fetchReturns(
  params: ReturnListParams
): Promise<{ items: TaxReturn[]; meta: Meta }> {
  const body = (
    await apiClient.get<ApiResponse<TaxReturn[]>>(apiPaths.returns.list, {
      params,
    })
  ).data
  return {
    items: unwrapApiPayload(body),
    meta: body.meta ?? { page: params.page, size: params.size, total: 0 },
  }
}

export async function fetchReturn(id: string): Promise<TaxReturn> {
  return unwrapApiPayload(
    (await apiClient.get<ApiResponse<TaxReturn>>(apiPaths.returns.one(id))).data
  )
}

/** `POST /returns`: a new draft (TASK-F1002). */
export async function createReturn(body: ReturnRequest): Promise<TaxReturn> {
  return unwrapApiPayload(
    (await apiClient.post<ApiResponse<TaxReturn>>(apiPaths.returns.list, body))
      .data
  )
}

/** `PUT /returns/{id}`: changes a draft; only its filer may. */
export async function updateReturn(
  id: string,
  body: ReturnRequest
): Promise<TaxReturn> {
  const { taxYear, particulars } = body
  return unwrapApiPayload(
    (
      await apiClient.put<ApiResponse<TaxReturn>>(apiPaths.returns.one(id), {
        taxYear,
        particulars,
      })
    ).data
  )
}

/** `POST /returns/{id}/{submit|finalize|cancel}` (TASK-F1003); submit needs `filedOn`. */
export async function actOnReturn(
  id: string,
  action: ReturnAction,
  filedOn?: string
): Promise<TaxReturn> {
  return unwrapApiPayload(
    (
      await apiClient.post<ApiResponse<TaxReturn>>(
        apiPaths.returns.action(id, action),
        action === "submit" ? { filedOn } : undefined
      )
    ).data
  )
}
