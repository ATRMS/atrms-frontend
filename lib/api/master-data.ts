import { apiClient } from "@/lib/api/client"
import { unwrapApiPayload } from "@/lib/api/envelope"
import type {
  ApiListParams,
  ApiResponse,
  PaginatedListResponse,
} from "@/types/api"

export async function fetchMasterDataList<T>(
  path: string,
  params: ApiListParams
): Promise<PaginatedListResponse<T>> {
  const response = await apiClient.get<PaginatedListResponse<T>>(path, {
    params,
  })
  return response.data
}

export async function fetchMasterDataCollection<T>(path: string): Promise<T> {
  const response = await apiClient.get<ApiResponse<T>>(path)
  return unwrapApiPayload(response.data)
}

export async function saveMasterDataRecord<TRecord, TPayload>(
  collectionPath: string,
  detailPath: string | null,
  payload: TPayload
): Promise<TRecord> {
  const response = detailPath
    ? await apiClient.put<ApiResponse<TRecord>>(detailPath, payload)
    : await apiClient.post<ApiResponse<TRecord>>(collectionPath, payload)
  return unwrapApiPayload(response.data)
}

export async function patchMasterDataRecord<TRecord>(
  path: string,
  body?: unknown
): Promise<TRecord> {
  const response = await apiClient.patch<ApiResponse<TRecord>>(path, body)
  return unwrapApiPayload(response.data)
}

/** Deletes a record nothing uses (a soft delete on the server); 409 `master-data.entry.in-use` otherwise. */
export async function deleteMasterDataRecord(path: string): Promise<void> {
  await apiClient.delete(path)
}

/** Posts to an action with no body, such as a preload, and returns its answer. */
export async function postMasterDataAction<T>(path: string): Promise<T> {
  const response = await apiClient.post<ApiResponse<T>>(path)
  return unwrapApiPayload(response.data)
}

/** Sends a file as the multipart part `file`, and returns the answer. */
export async function uploadMasterDataFile<T>(
  path: string,
  file: File
): Promise<T> {
  const body = new FormData()
  body.append("file", file)
  const response = await apiClient.post<ApiResponse<T>>(path, body, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return unwrapApiPayload(response.data)
}
