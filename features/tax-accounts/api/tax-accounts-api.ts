import { apiClient } from "@/lib/api/client"
import { apiPaths, type OpeningBalanceAction } from "@/lib/api/endpoints"
import { unwrapApiPayload } from "@/lib/api/envelope"
import type {
  Arrears,
  Attachment,
  AttachmentDownload,
  Ledger,
  OpeningBalance,
  OpeningBalanceRequest,
  LedgerFilters,
  StatementDocument,
  StatementRequest,
  TaxAccountList,
  TaxAccountListParams,
} from "@/features/tax-accounts/types"
import type { ApiResponse, Meta, PaginatedListResponse } from "@/types/api"

/** Every Tax Account in the user's offices, with the totals of all that match (TASK-F908). */
export async function fetchTaxAccounts(
  params: TaxAccountListParams
): Promise<{ list: TaxAccountList; meta: Meta }> {
  const body = (
    await apiClient.get<ApiResponse<TaxAccountList>>(
      apiPaths.taxAccounts.list,
      {
        params,
      }
    )
  ).data
  return {
    list: unwrapApiPayload(body),
    meta: body.meta ?? { page: params.page, size: params.size, total: 0 },
  }
}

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

// ---- Opening balances (TASK-F909, F910) ----

export async function fetchOpeningBalances(
  accountId: string,
  page: number
): Promise<PaginatedListResponse<OpeningBalance>> {
  return (
    await apiClient.get<PaginatedListResponse<OpeningBalance>>(
      apiPaths.taxAccounts.openingBalances(accountId),
      { params: { page, size: 20 } }
    )
  ).data
}

/** By the opening balance's own id, as the Approvals inbox names it. */
export async function fetchOpeningBalance(id: string): Promise<OpeningBalance> {
  return unwrapApiPayload(
    (
      await apiClient.get<ApiResponse<OpeningBalance>>(
        apiPaths.taxAccounts.openingBalanceById(id)
      )
    ).data
  )
}

/** A new one answers HTTP 201 (the envelope says 200); a change is only for its maker. */
export async function saveOpeningBalance(
  accountId: string,
  id: string | null,
  request: OpeningBalanceRequest
): Promise<OpeningBalance> {
  const response = id
    ? await apiClient.put<ApiResponse<OpeningBalance>>(
        apiPaths.taxAccounts.openingBalance(accountId, id),
        request
      )
    : await apiClient.post<ApiResponse<OpeningBalance>>(
        apiPaths.taxAccounts.openingBalances(accountId),
        request
      )
  return unwrapApiPayload(response.data)
}

export async function actOnOpeningBalance(
  accountId: string,
  id: string,
  action: OpeningBalanceAction,
  remarks?: string
): Promise<OpeningBalance> {
  return unwrapApiPayload(
    (
      await apiClient.post<ApiResponse<OpeningBalance>>(
        apiPaths.taxAccounts.openingBalanceAction(accountId, id, action),
        remarks ? { remarks } : {}
      )
    ).data
  )
}

/** The old system's statement, attached to the Tax Account before the opening balance names it. */
export async function uploadEvidence(
  accountId: string,
  file: File
): Promise<Attachment> {
  const body = new FormData()
  body.append("file", file)
  body.append("ownerType", "TAX_ACCOUNT")
  body.append("ownerId", accountId)
  body.append("documentType", "LEGACY_STATEMENT")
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

/** A short-lived link to an attachment; 409 ATTACHMENT_SCAN_PENDING while it is being checked. */
export async function fetchAttachmentLink(
  id: string
): Promise<AttachmentDownload> {
  return unwrapApiPayload(
    (
      await apiClient.get<ApiResponse<AttachmentDownload>>(
        apiPaths.attachment(id)
      )
    ).data
  )
}
