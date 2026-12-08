import { apiClient } from "@/lib/api/client"
import { apiPaths } from "@/lib/api/endpoints"
import { unwrapApiPayload } from "@/lib/api/envelope"
import type { Attachment } from "@/features/tax-accounts/types"
import type { ApiResponse } from "@/types/api"

/** The record types Epic 10 keeps files under (TASK-F1002, F1006, F1009). */
export type FileOwner =
  | "TAX_RETURN"
  | "TAX_ACCOUNT"
  | "OBJECTION"
  | "ASSESSMENT"

/** `GET /attachments?ownerType=&ownerId=`: a record's files, newest first. */
export async function fetchFiles(
  ownerType: FileOwner,
  ownerId: string
): Promise<Attachment[]> {
  return unwrapApiPayload(
    (
      await apiClient.get<ApiResponse<Attachment[]>>(apiPaths.attachments, {
        params: { ownerType, ownerId },
      })
    ).data
  )
}

/** `POST /attachments`: uploads one file for a record; it is checked for viruses afterwards. */
export async function uploadFile(
  ownerType: FileOwner,
  ownerId: string,
  documentType: string,
  file: File
): Promise<Attachment> {
  const body = new FormData()
  body.append("file", file)
  body.append("ownerType", ownerType)
  body.append("ownerId", ownerId)
  body.append("documentType", documentType)
  return unwrapApiPayload(
    (
      await apiClient.post<ApiResponse<Attachment>>(
        apiPaths.attachments,
        body,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      )
    ).data
  )
}

/** "412 KB", "1.2 MB". */
export function sizeText(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
