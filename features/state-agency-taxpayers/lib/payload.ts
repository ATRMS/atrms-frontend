import type { StateAgencyFormValues } from "@/features/state-agency-taxpayers/schemas"
import type {
  RegisterStateAgencyPayload,
  StateAgencyTaxpayer,
  UpdateStateAgencyTaxpayerPayload,
} from "@/features/state-agency-taxpayers/types"

/** A new registration; the language is left out for the state's default. */
export function toRegisterStateAgencyPayload(
  v: StateAgencyFormValues
): RegisterStateAgencyPayload {
  const out: RegisterStateAgencyPayload = {
    stateAgencyId: v.stateAgencyId,
    taxOfficeId: v.taxOfficeId,
    lgaId: v.lgaId,
  }
  if (v.language) out.language = v.language
  return out
}

export function stateAgencyToFormValues(
  t: StateAgencyTaxpayer
): StateAgencyFormValues {
  return {
    stateAgencyId: t.stateAgencyId,
    taxOfficeId: t.taxOfficeId,
    lgaId: t.lgaId ?? "",
    language: t.language ?? "",
  }
}

/** An edit sends only the tax office, LGA or language that changed; the agency is never sent. */
export function buildStateAgencyUpdatePayload(
  record: StateAgencyTaxpayer,
  v: StateAgencyFormValues
): UpdateStateAgencyTaxpayerPayload {
  const before = stateAgencyToFormValues(record)
  const out: UpdateStateAgencyTaxpayerPayload = {}
  for (const key of ["taxOfficeId", "lgaId", "language"] as const) {
    if (v[key] !== before[key] && v[key] !== "") out[key] = v[key]
  }
  return out
}

/** "MDA01 — Ministry of Finance", as the directory shows it. */
export function agencyLabel(t: {
  agencyCode: string
  agencyName: string
}): string {
  return `${t.agencyCode} — ${t.agencyName}`
}
