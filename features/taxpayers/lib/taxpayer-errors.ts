import type { RegistrationStatus } from "@/features/taxpayers/types"
import type { ApiError } from "@/types/api"

/** One existing registration a capture or edit matched (TASK-F808). */
export interface DuplicateMatch {
  field: "nin" | "cacNumber" | "phone" | "email"
  taxpayerId: string
  taxId: string | null
  name: string
  registrationStatus: RegistrationStatus
}

/** The matches of a 409 `taxpayer.duplicate`; null for any other error. */
export function duplicateMatches(err: ApiError): DuplicateMatch[] | null {
  if (err.messageKey !== "taxpayer.duplicate") return null
  const matches = (err.details as { matches?: unknown } | undefined)?.matches
  return Array.isArray(matches) ? (matches as DuplicateMatch[]) : []
}

const FIELD_LABEL: Record<DuplicateMatch["field"], string> = {
  nin: "NIN",
  cacNumber: "CAC number",
  phone: "phone",
  email: "email",
}

const FIELD_TITLE: Record<DuplicateMatch["field"], string> = {
  nin: "NIN",
  cacNumber: "CAC number",
  phone: "Phone",
  email: "Email",
}

/** "Matches on" in a list of matches: NIN, CAC number, Phone or Email. */
export function duplicateFieldTitle(field: DuplicateMatch["field"]): string {
  return FIELD_TITLE[field] ?? field
}

/**
 * The matches as one sentence, for a supervisor's approval refused by a duplicate (the officer's
 * forms open the duplicate dialog instead): "This registration matches Ngozi Eze, awaiting
 * approval (phone, email)."
 */
export function describeDuplicates(matches: DuplicateMatch[]): string {
  const byTaxpayer = new Map<string, { m: DuplicateMatch; fields: string[] }>()
  for (const m of matches) {
    const entry = byTaxpayer.get(m.taxpayerId) ?? { m, fields: [] }
    entry.fields.push(FIELD_LABEL[m.field] ?? m.field)
    byTaxpayer.set(m.taxpayerId, entry)
  }
  const parts = [...byTaxpayer.values()].map(({ m, fields }) => {
    const who = m.taxId
      ? `${m.name}, ${m.taxId}`
      : `${m.name}, awaiting approval`
    return `${who} (${fields.join(", ")})`
  })
  return `This registration matches ${parts.join("; ")}.`
}

/** The shortest reason the server accepts for registering despite a phone or email match. */
export const DUPLICATE_REASON_MIN = 10

/** A NIN or CAC number match, which no reason can accept; null when every match is a phone or email. */
export function blockingMatch(
  matches: DuplicateMatch[]
): "nin" | "cacNumber" | null {
  const m = matches.find((x) => x.field === "nin" || x.field === "cacNumber")
  return m ? (m.field as "nin" | "cacNumber") : null
}

/** The server's refusal of a reason that is too short (400 `taxpayer.duplicate.override-reason`). */
export function duplicateReasonRefusal(err: ApiError): string | null {
  return err.messageKey === "taxpayer.duplicate.override-reason"
    ? err.message
    : null
}

/** The answer of a NIN or CAC check that refused a save (TASK-F809). */
export interface VerificationRefusal {
  kind: "NIN" | "CAC"
  result: "MISMATCH" | "NOT_FOUND" | "UNAVAILABLE"
  registryName: string | null
}

export function verificationRefusal(err: ApiError): VerificationRefusal | null {
  if (
    err.messageKey !== "taxpayer.verification.failed" &&
    err.messageKey !== "taxpayer.verification.unavailable"
  ) {
    return null
  }
  return (err.details as VerificationRefusal | undefined) ?? null
}

/** What to show under the NIN or CAC number for a check or a refused save. */
export function describeVerification(v: {
  result: VerificationRefusal["result"] | "VERIFIED"
  registryName: string | null
}): string {
  switch (v.result) {
    case "VERIFIED":
      return "Verified."
    case "MISMATCH":
      return v.registryName
        ? `The registry has this number under ${v.registryName}.`
        : "The registry has this number under another name."
    case "NOT_FOUND":
      return "The registry has no such number."
    case "UNAVAILABLE":
      return "The registry isn't answering. Try again shortly."
  }
}

/** A save refused because the registry didn't answer (503): the form offers Try again. */
export function registryUnavailable(err: ApiError): boolean {
  return verificationRefusal(err)?.result === "UNAVAILABLE"
}
