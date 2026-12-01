/** Shows a decimal-string amount as naira; the string itself is what is sent and stored. */
export function formatNaira(value: string | null | undefined): string {
  if (value === null || value === undefined || value === "") {
    return "—"
  }
  const n = Number.parseFloat(value)
  if (!Number.isFinite(n)) {
    return String(value)
  }
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n)
}

export function genderLabel(code: string | null): string {
  if (!code) return "—"
  switch (code) {
    case "MALE":
      return "Male"
    case "FEMALE":
      return "Female"
    case "OTHER":
      return "Other"
    default:
      return code
  }
}

export function maritalStatusLabel(code: string | null): string {
  if (!code) return "—"
  switch (code) {
    case "SINGLE":
      return "Single"
    case "MARRIED":
      return "Married"
    case "DIVORCED":
      return "Divorced"
    case "WIDOWED":
      return "Widowed"
    default:
      return code
  }
}
