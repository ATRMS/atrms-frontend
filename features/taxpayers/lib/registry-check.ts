import type { VerifyIdentityPayload } from "@/features/taxpayers/types"

/** A NIN check once the NIN has its 11 digits and both names are filled in; else null. */
export function ninCheckRequest(v: {
  nin: string
  firstName: string
  lastName: string
  dateOfBirth: string
}): VerifyIdentityPayload | null {
  const nin = v.nin.trim()
  const firstName = v.firstName.trim()
  const lastName = v.lastName.trim()
  if (!/^\d{11}$/.test(nin) || !firstName || !lastName) return null
  return {
    kind: "NIN",
    number: nin,
    firstName,
    lastName,
    ...(v.dateOfBirth ? { dateOfBirth: v.dateOfBirth } : {}),
  }
}

/** A CAC check once the CAC number and the company name are filled in; else null. */
export function cacCheckRequest(v: {
  cacNumber: string
  companyName: string
}): VerifyIdentityPayload | null {
  const number = v.cacNumber.trim()
  const companyName = v.companyName.trim()
  if (!number || !companyName) return null
  return { kind: "CAC", number, companyName }
}
