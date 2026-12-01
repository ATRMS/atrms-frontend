import type {
  CorporateFormValues,
  DirectorFormValues,
} from "@/features/corporate-taxpayers/schemas"
import type {
  CorporateTaxpayer,
  DirectorPayload,
  RegisterCorporatePayload,
  UpdateCorporateTaxpayerPayload,
} from "@/features/corporate-taxpayers/types"

const SCALARS = [
  "taxOfficeId",
  "lgaId",
  "language",
  "companyName",
  "cacNumber",
  "businessRegistrationNumber",
  "dateOfIncorporation",
  "companyType",
  "businessLineId",
  "phone",
  "email",
  "registeredAddress",
  "operatingAddress",
  "contactName",
  "contactPhone",
  "contactEmail",
  "annualTurnover",
  "employeeCount",
] as const

function director(d: DirectorFormValues): DirectorPayload {
  const out: DirectorPayload = { fullName: d.fullName, position: d.position }
  for (const key of ["nin", "phone", "email", "appointedOn"] as const) {
    if (d[key]) out[key] = d[key]
  }
  return out
}

function scalar(key: (typeof SCALARS)[number], value: string): string | number {
  return key === "employeeCount" ? Number(value) : value
}

/** A new registration: every filled-in field, and the directors without empty extras. */
export function toRegisterCorporatePayload(
  v: CorporateFormValues
): RegisterCorporatePayload {
  const out: Record<string, unknown> = { directors: v.directors.map(director) }
  for (const key of SCALARS) {
    if (v[key] !== "") out[key] = scalar(key, v[key])
  }
  return out as unknown as RegisterCorporatePayload
}

export function corporateToFormValues(
  t: CorporateTaxpayer
): CorporateFormValues {
  return {
    taxOfficeId: t.taxOfficeId,
    lgaId: t.lgaId ?? "",
    language: t.language ?? "",
    companyName: t.companyName,
    cacNumber: t.cacNumber ?? "",
    businessRegistrationNumber: t.businessRegistrationNumber ?? "",
    dateOfIncorporation: t.dateOfIncorporation ?? "",
    companyType: t.companyType ?? "",
    businessLineId: t.businessLineId ?? "",
    phone: t.phone ?? "",
    email: t.email ?? "",
    registeredAddress: t.registeredAddress ?? "",
    operatingAddress: t.operatingAddress ?? "",
    contactName: t.contactName ?? "",
    contactPhone: t.contactPhone ?? "",
    contactEmail: t.contactEmail ?? "",
    annualTurnover: t.annualTurnover ?? "",
    employeeCount: t.employeeCount == null ? "" : String(t.employeeCount),
    directors: t.directors.map((d) => ({
      fullName: d.fullName,
      position: d.position,
      nin: d.nin ?? "",
      phone: d.phone ?? "",
      email: d.email ?? "",
      appointedOn: d.appointedOn ?? "",
    })),
  }
}

/**
 * An edit sends only what changed; an empty field isn't sent, because the backend keeps a
 * field it isn't sent. Directors are sent only when the list changed, and then whole.
 */
export function buildCorporateUpdatePayload(
  record: CorporateTaxpayer,
  v: CorporateFormValues
): UpdateCorporateTaxpayerPayload {
  const before = corporateToFormValues(record)
  const out: Record<string, unknown> = {}
  for (const key of SCALARS) {
    if (v[key] !== before[key] && v[key] !== "") out[key] = scalar(key, v[key])
  }
  if (JSON.stringify(v.directors) !== JSON.stringify(before.directors)) {
    out.directors = v.directors.map(director)
  }
  return out as UpdateCorporateTaxpayerPayload
}
