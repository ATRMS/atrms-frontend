import axios from "axios"

import { apiClient } from "@/lib/api/client"
import { apiPaths } from "@/lib/api/endpoints"
import { unwrapApiPayload } from "@/lib/api/envelope"
import {
  taxpayersListRequestParams,
  type TaxpayersListParams,
} from "@/features/taxpayers/lib/list-params"
import type {
  TaxpayerCategory,
  TaxpayerSummary,
} from "@/features/taxpayers/types"
import type { ApiResponse, PaginatedListResponse } from "@/types/api"

export type { TaxpayersListParams }

/** `GET /taxpayers`: one list for every category. */
export async function fetchTaxpayers(
  params: TaxpayersListParams
): Promise<PaginatedListResponse<TaxpayerSummary>> {
  const res = await apiClient.get<PaginatedListResponse<TaxpayerSummary>>(
    apiPaths.taxpayers.collection,
    { params: taxpayersListRequestParams(params) }
  )
  return res.data
}

/** A list fetcher fixed to one category, for the category tabs. */
export function taxpayersOfCategory(category: TaxpayerCategory) {
  return (params: TaxpayersListParams) =>
    fetchTaxpayers({ ...params, category })
}

export async function fetchTaxpayerSummary(
  id: string
): Promise<TaxpayerSummary> {
  const res = await apiClient.get<ApiResponse<TaxpayerSummary>>(
    apiPaths.taxpayers.summary(id)
  )
  return unwrapApiPayload(res.data)
}

/** `GET /taxpayers/lookup?taxId=`; null when no taxpayer has this Tax ID. */
export async function fetchTaxpayerByTaxId(
  taxId: string
): Promise<TaxpayerSummary | null> {
  try {
    const res = await apiClient.get<ApiResponse<TaxpayerSummary>>(
      apiPaths.taxpayers.lookup,
      { params: { taxId } }
    )
    return unwrapApiPayload(res.data)
  } catch (e) {
    if (axios.isAxiosError(e) && e.response?.status === 404) return null
    throw e
  }
}
