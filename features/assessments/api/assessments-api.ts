import { apiClient } from "@/lib/api/client"
import { apiPaths, type AssessmentAction } from "@/lib/api/endpoints"
import { unwrapApiPayload } from "@/lib/api/envelope"
import type {
  Assessment,
  AssessmentListParams,
  ChangesRequest,
  DraftRequest,
  NoticeDocument,
} from "@/features/assessments/types"
import type { ApiResponse, Meta } from "@/types/api"

/** `GET /assessments`: newest tax year first; `unassigned` lists the office's queue (TASK-F1004). */
export async function fetchAssessments(
  params: AssessmentListParams
): Promise<{ items: Assessment[]; meta: Meta }> {
  const body = (
    await apiClient.get<ApiResponse<Assessment[]>>(apiPaths.assessments.list, {
      params,
    })
  ).data
  return {
    items: unwrapApiPayload(body),
    meta: body.meta ?? { page: params.page, size: params.size, total: 0 },
  }
}

export async function fetchAssessment(id: string): Promise<Assessment> {
  return unwrapApiPayload(
    (await apiClient.get<ApiResponse<Assessment>>(apiPaths.assessments.one(id)))
      .data
  )
}

/** `POST /assessments`: Best of judgement, Jeopardy or Additional (TASK-F1005). */
export async function createAssessment(
  body: DraftRequest
): Promise<Assessment> {
  return unwrapApiPayload(
    (
      await apiClient.post<ApiResponse<Assessment>>(
        apiPaths.assessments.list,
        body
      )
    ).data
  )
}

/** `POST /assessments/from-return/{returnId}`: a PIT return assessment, prefilled from the return. */
export async function assessFromReturn(returnId: string): Promise<Assessment> {
  return unwrapApiPayload(
    (
      await apiClient.post<ApiResponse<Assessment>>(
        apiPaths.assessments.fromReturn(returnId)
      )
    ).data
  )
}

/** `PUT /assessments/{id}`: saves the tabs; the backend works the computation out again. */
export async function updateAssessment(
  id: string,
  body: ChangesRequest
): Promise<Assessment> {
  return unwrapApiPayload(
    (
      await apiClient.put<ApiResponse<Assessment>>(
        apiPaths.assessments.one(id),
        body
      )
    ).data
  )
}

/** `POST /assessments/{id}/{action}` (TASK-F1007); return and reject need remarks. */
export async function actOnAssessment(
  id: string,
  action: AssessmentAction,
  remarks?: string
): Promise<Assessment> {
  return unwrapApiPayload(
    (
      await apiClient.post<ApiResponse<Assessment>>(
        apiPaths.assessments.action(id, action),
        remarks ? { remarks } : undefined
      )
    ).data
  )
}

/** `GET /assessments/{id}/notice`: the Notice of Assessment served (TASK-F1008). */
export async function fetchNotice(id: string): Promise<NoticeDocument> {
  return unwrapApiPayload(
    (
      await apiClient.get<ApiResponse<NoticeDocument>>(
        apiPaths.assessments.notice(id)
      )
    ).data
  )
}

/** `POST /assessments/{id}/notice/reissue`: a new version with the same figures. */
export async function reissueNotice(id: string): Promise<NoticeDocument> {
  return unwrapApiPayload(
    (
      await apiClient.post<ApiResponse<NoticeDocument>>(
        apiPaths.assessments.reissueNotice(id)
      )
    ).data
  )
}
