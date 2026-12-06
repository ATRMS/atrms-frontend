import { apiClient } from "@/lib/api/client"
import { apiPaths } from "@/lib/api/endpoints"
import { unwrapApiPayload } from "@/lib/api/envelope"
import type {
  Arrears,
  Ledger,
  LedgerFilters,
  StatementDocument,
  StatementRequest,
} from "@/features/tax-accounts/types"
import type { ApiResponse, Meta, PaginatedListResponse } from "@/types/api"

export async function fetchLedger(
  accountId: string,
  params: LedgerFilters & { page: number; size: number }
): Promise<{ ledger: Ledger; meta: Meta }> {
  const body = (
    await apiClient.get<ApiResponse<Ledger>>(
      apiPaths.taxAccounts.ledger(accountId),
      {
        params,
      }
    )
  ).data
  return {
    ledger: unwrapApiPayload(body),
    meta: body.meta ?? { page: params.page, size: params.size, total: 0 },
  }
}

export async function fetchArrears(
  accountId: string,
  asOf?: string
): Promise<Arrears> {
  return unwrapApiPayload(
    (
      await apiClient.get<ApiResponse<Arrears>>(
        apiPaths.taxAccounts.arrears(accountId),
        {
          params: asOf ? { asOf } : undefined,
        }
      )
    ).data
  )
}

export async function fetchStatements(
  accountId: string,
  page: number
): Promise<PaginatedListResponse<StatementDocument>> {
  return (
    await apiClient.get<PaginatedListResponse<StatementDocument>>(
      apiPaths.taxAccounts.statements(accountId),
      { params: { page, size: 20 } }
    )
  ).data
}

/** Answers HTTP 201; the envelope's own status says 200, as every create does. */
export async function makeStatement(
  accountId: string,
  request: StatementRequest
): Promise<StatementDocument> {
  return unwrapApiPayload(
    (
      await apiClient.post<ApiResponse<StatementDocument>>(
        apiPaths.taxAccounts.statements(accountId),
        request
      )
    ).data
  )
}

/**
 * Saves a document's PDF. It needs the bearer token, so a plain link won't do: the file comes
 * through the API client as a blob and is handed to the browser to save.
 */
export async function downloadDocument(
  id: string,
  fileName: string
): Promise<void> {
  const response = await apiClient.get<Blob>(apiPaths.documents.download(id), {
    responseType: "blob",
  })
  const url = URL.createObjectURL(response.data)
  const link = Object.assign(document.createElement("a"), {
    href: url,
    download: fileName,
  })
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
