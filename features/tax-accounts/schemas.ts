import { z } from "zod"

import { MONEY_INPUT, toAmount } from "@/lib/money"
import type {
  OpeningBalance,
  OpeningBalanceRequest,
} from "@/features/tax-accounts/types"

/** The opening balance form (TASK-F909). Evidence is needed to submit, not to save a draft. */
export const openingBalanceSchema = z.object({
  taxTypeId: z.string().min(1, "Choose the tax type"),
  taxYear: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Enter a year like 2023")
    .refine((v) => Number(v) >= 1900 && Number(v) <= 2200, "From 1900 to 2200"),
  amount: z
    .string()
    .trim()
    .min(1, "Enter the amount")
    .refine((v) => MONEY_INPUT.test(v), "Enter an amount like 250,000.00")
    .refine((v) => !/^0*(\.0+)?$/.test(toAmount(v)), "Enter at least 0.01"),
  effectiveDate: z.string().min(1, "Choose the old system's due date"),
  legacyReference: z
    .string()
    .trim()
    .min(1, "Enter the old system's reference")
    .max(40, "At most 40 characters"),
  evidenceAttachmentId: z.string(),
})
export type OpeningBalanceForm = z.infer<typeof openingBalanceSchema>

export function openingBalanceDefaults(
  existing?: OpeningBalance | null
): OpeningBalanceForm {
  return {
    taxTypeId: existing?.taxTypeId ?? "",
    taxYear: existing ? String(existing.taxYear) : "",
    amount: existing?.amount.amount ?? "",
    effectiveDate: existing?.effectiveDate ?? "",
    legacyReference: existing?.legacyReference ?? "",
    evidenceAttachmentId: existing?.evidenceAttachmentId ?? "",
  }
}

export function toOpeningBalanceRequest(
  form: OpeningBalanceForm
): OpeningBalanceRequest {
  return {
    taxTypeId: form.taxTypeId,
    taxYear: Number(form.taxYear),
    amount: toAmount(form.amount),
    effectiveDate: form.effectiveDate,
    legacyReference: form.legacyReference.trim(),
    evidenceAttachmentId: form.evidenceAttachmentId || undefined,
  }
}

/** Where each refusal shows (TASK-F909, Errors). Anything else goes at the top of the form. */
export const OPENING_BALANCE_FIELD_KEYS = {
  "tax-account.opening-balance.evidence-required": "evidenceAttachmentId",
  "tax-account.opening-balance.evidence-invalid": "evidenceAttachmentId",
} as const
