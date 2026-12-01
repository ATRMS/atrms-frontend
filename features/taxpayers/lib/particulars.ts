import type { LookupEntry } from "@/lib/query/lookups"
import type { VersionSource } from "@/features/taxpayers/types"

/** The form's label for each particular a version keeps, for every category (TASK-F811). */
export const PARTICULAR_LABELS: Record<string, string> = {
  firstName: "First name",
  middleName: "Middle name",
  lastName: "Last name",
  dateOfBirth: "Date of birth",
  gender: "Gender",
  maritalStatus: "Marital status",
  nationality: "Nationality",
  nin: "NIN",
  bvn: "BVN",
  phone: "Phone",
  email: "Email",
  address: "Address",
  lgaId: "LGA of the address",
  lgaOfOrigin: "LGA of origin",
  stateOfOrigin: "State of origin",
  taxOfficeId: "Tax office",
  language: "Preferred language",
  professionId: "Profession",
  employerTaxId: "Employer",
  annualIncome: "Annual income",
  companyName: "Company name",
  cacNumber: "CAC number",
  businessRegistrationNumber: "Business registration number",
  dateOfIncorporation: "Date of incorporation",
  companyType: "Company type",
  businessLineId: "Business line",
  registeredAddress: "Registered address",
  operatingAddress: "Operating address",
  contactName: "Contact person",
  contactPhone: "Contact phone",
  contactEmail: "Contact email",
  annualTurnover: "Annual turnover",
  employeeCount: "Number of employees",
  directors: "Directors",
  stateAgencyId: "State Agency",
}

export function particularLabel(field: string): string {
  return PARTICULAR_LABELS[field] ?? field
}

/** "What changed" in the history: the labels, or "Registered" for version 1. */
export function changedFieldsText(version: number, fields: string[]): string {
  if (version === 1 || fields.length === 0) return "Registered"
  return fields.map(particularLabel).join(", ")
}

const SOURCE_LABELS: Record<VersionSource, string> = {
  REGISTRATION: "Registration",
  OFFICER: "Officer",
  EMPLOYER_NOTICE: "Employer notice",
}

export function versionSourceLabel(source: VersionSource): string {
  return SOURCE_LABELS[source] ?? source
}

/** The particulars that hold a reference ID, and the lookup that names it. */
const REFERENCE_LOOKUP: Record<
  string,
  "lgas" | "taxOffices" | "professions" | "businessLines" | "stateAgencies"
> = {
  lgaId: "lgas",
  taxOfficeId: "taxOffices",
  professionId: "professions",
  businessLineId: "businessLines",
  stateAgencyId: "stateAgencies",
}

export const PARTICULAR_LOOKUP_TYPES = [
  "lgas",
  "taxOffices",
  "professions",
  "businessLines",
  "stateAgencies",
] as const

/** Field order: the label map's, then anything the map doesn't know. */
export function particularFields(
  particulars: Record<string, unknown>
): string[] {
  const known = Object.keys(PARTICULAR_LABELS).filter((k) => k in particulars)
  const rest = Object.keys(particulars).filter((k) => !(k in PARTICULAR_LABELS))
  return [...known, ...rest]
}

/**
 * One particular as text: a reference ID as the name the lookups give it (or the ID when it isn't
 * listed), an empty value as "—". Directors are shown by the caller.
 */
export function particularText(
  field: string,
  value: unknown,
  lookups?: Partial<Record<string, LookupEntry[]>>
): string {
  if (value === null || value === undefined || value === "") return "—"
  const lookup = REFERENCE_LOOKUP[field]
  if (lookup && typeof value === "string") {
    const entry = lookups?.[lookup]?.find((e) => e.id === value)
    return entry ? entry.name : value
  }
  return String(value)
}

export interface VersionDirector {
  fullName?: string
  position?: string
  nin?: string | null
  phone?: string | null
  email?: string | null
  appointedOn?: string | null
}

/** A director in one line: "Ada Obi, Managing Director (NIN 12345678901)". */
export function directorText(d: VersionDirector): string {
  const head = [d.fullName, d.position].filter(Boolean).join(", ")
  return d.nin ? `${head} (NIN ${d.nin})` : head
}
