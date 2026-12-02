import type {
  RegistrationStatus,
  TaxpayerCategory,
  TaxpayerStatus,
} from "@/features/taxpayers/types"
import type { ApiListParams } from "@/types/api"

export type TaxpayersListParams = ApiListParams & {
  category?: TaxpayerCategory | string
  status?: TaxpayerStatus | string
  /** Approved taxpayers only when left out. */
  registrationStatus?: RegistrationStatus | string
  taxOfficeId?: string
}

function present(v: unknown): v is string {
  return typeof v === "string" && v.trim() !== "" && v !== "__all__"
}

/** Drops empty and "all" filters, so the backend's defaults apply. */
export function taxpayersListRequestParams(
  params: TaxpayersListParams
): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "number") out[key] = value
    else if (present(value)) out[key] = value.trim()
  }
  return out
}
