import type { CorporateCompanyType } from "@/features/corporate-taxpayers/types"

export const COMPANY_TYPES: { value: CorporateCompanyType; label: string }[] = [
  { value: "LLC", label: "Limited liability company" },
  { value: "PLC", label: "Public limited company" },
  { value: "PARTNERSHIP", label: "Partnership" },
  { value: "SOLE_PROPRIETORSHIP", label: "Sole proprietorship" },
  { value: "NGO", label: "NGO" },
  { value: "GOVERNMENT", label: "Government" },
]

export function companyTypeLabel(code: CorporateCompanyType | null): string {
  if (!code) return "—"
  return COMPANY_TYPES.find((t) => t.value === code)?.label ?? code
}
