import type { IndividualFormValues } from "@/features/individual-taxpayers/schemas"
import type {
  IndividualTaxpayer,
  RegisterIndividualPayload,
  UpdateIndividualTaxpayerPayload,
} from "@/features/individual-taxpayers/types"

type Optional = Exclude<
  keyof RegisterIndividualPayload,
  | "taxOfficeId"
  | "lgaId"
  | "firstName"
  | "lastName"
  | "nin"
  | "phone"
  | "address"
  | "professionId"
>

const OPTIONAL: Optional[] = [
  "language",
  "middleName",
  "dateOfBirth",
  "gender",
  "maritalStatus",
  "nationality",
  "bvn",
  "email",
  "lgaOfOrigin",
  "stateOfOrigin",
  "employerTaxId",
  "annualIncome",
]

/** A new registration: the required fields, and the optional ones that were filled in. */
export function toRegisterIndividualPayload(
  v: IndividualFormValues
): RegisterIndividualPayload {
  const payload: RegisterIndividualPayload = {
    taxOfficeId: v.taxOfficeId,
    lgaId: v.lgaId,
    firstName: v.firstName,
    lastName: v.lastName,
    nin: v.nin,
    phone: v.phone,
    address: v.address,
    professionId: v.professionId,
  }
  for (const key of OPTIONAL) {
    const value = v[key as keyof IndividualFormValues]
    if (typeof value === "string" && value !== "") {
      ;(payload as unknown as Record<string, string>)[key] = value
    }
  }
  return payload
}

/** The form's values for a record; null becomes empty. */
export function individualToFormValues(
  t: IndividualTaxpayer
): IndividualFormValues {
  return {
    taxOfficeId: t.taxOfficeId,
    lgaId: t.lgaId ?? "",
    language: t.language ?? "",
    firstName: t.firstName,
    middleName: t.middleName ?? "",
    lastName: t.lastName,
    dateOfBirth: t.dateOfBirth ?? "",
    gender: t.gender ?? "",
    maritalStatus: t.maritalStatus ?? "",
    nationality: t.nationality ?? "",
    nin: t.nin ?? "",
    bvn: t.bvn ?? "",
    phone: t.phone ?? "",
    email: t.email ?? "",
    address: t.address ?? "",
    lgaOfOrigin: t.lgaOfOrigin ?? "",
    stateOfOrigin: t.stateOfOrigin ?? "",
    professionId: t.professionId ?? "",
    employerTaxId: t.employer?.taxId ?? "",
    annualIncome: t.annualIncome ?? "",
  }
}

/**
 * An edit sends only what changed. The backend keeps a field that isn't sent and ignores an
 * empty one, so a field can't be cleared; the employer is the exception, removed by an empty
 * `employerTaxId` (TASK-F812).
 */
export function buildIndividualUpdatePayload(
  record: IndividualTaxpayer,
  v: IndividualFormValues
): UpdateIndividualTaxpayerPayload {
  const before = individualToFormValues(record)
  const patch: Record<string, string> = {}
  for (const key of Object.keys(v) as (keyof IndividualFormValues)[]) {
    const next = v[key]
    if (next === before[key]) continue
    if (key === "employerTaxId" || next !== "") patch[key] = next
  }
  return patch as UpdateIndividualTaxpayerPayload
}
