const DUMMY_VALUES: Record<string, string> = {
  taxpayerName: "Ada Okafor",
  taxId: "EN-IND-2026-000001-23",
  /** Two older templates still say {{tin}}. */
  tin: "EN-IND-2026-000001-23",
  amount: "₦125,000",
  period: "Q1 2026",
  authorityName: "Enugu State IRS",
  firstName: "Chidi",
  username: "c.okafor",
  tempPassword: "TempPass!234",
  token: "A1B2C3D4",
  expiresIn: "30 minutes",
  receiptNumber: "RCP-2026-00421",
  reference: "IT_CIT v2",
  level: "1",
  dueAt: "3 Dec 2026, 10:00",
  link: "https://atrms.example.gov.ng/reset-password?token=…",
}

export function substituteTemplateVariables(text: string): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    return DUMMY_VALUES[key] ?? match
  })
}

export function smsCharacterCount(text: string): number {
  return [...text].length
}
