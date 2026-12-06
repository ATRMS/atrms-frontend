import { apiClient } from "@/lib/api/client"
import { apiPaths } from "@/lib/api/endpoints"
import { unwrapApiPayload } from "@/lib/api/envelope"
import type {
  BenefitInKindRequest,
  BenefitInKindResult,
  DueDatesResult,
  IndividualRequest,
  IndividualResult,
  PayeRequest,
  PayeResult,
  PenaltyRequest,
  PenaltyResult,
} from "@/features/tax-calculator/types"
import type { ApiResponse } from "@/types/api"

/** The calculator saves nothing: every call is a question, answered and forgotten (TASK-F901). */
async function calculate<TReq, TRes>(path: string, body: TReq): Promise<TRes> {
  return unwrapApiPayload(
    (await apiClient.post<ApiResponse<TRes>>(path, body)).data
  )
}

export const calculateIndividual = (body: IndividualRequest) =>
  calculate<IndividualRequest, IndividualResult>(apiPaths.tax.individual, body)

export const calculatePaye = (body: PayeRequest) =>
  calculate<PayeRequest, PayeResult>(apiPaths.tax.paye, body)

export const calculateBenefitInKind = (body: BenefitInKindRequest) =>
  calculate<BenefitInKindRequest, BenefitInKindResult>(
    apiPaths.tax.benefitInKind,
    body
  )

export const calculatePenalty = (body: PenaltyRequest) =>
  calculate<PenaltyRequest, PenaltyResult>(apiPaths.tax.penalty, body)

export async function fetchDueDates(year: number): Promise<DueDatesResult> {
  return unwrapApiPayload(
    (
      await apiClient.get<ApiResponse<DueDatesResult>>(apiPaths.tax.dueDates, {
        params: { year },
      })
    ).data
  )
}
