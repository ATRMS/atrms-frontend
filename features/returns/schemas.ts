import { z } from "zod"

import { formatAmount } from "@/lib/money"
import {
  individualSchema,
  toIndividualRequest,
} from "@/features/tax-calculator/schemas"
import type { IndividualRequest } from "@/features/tax-calculator/types"
import type { ReturnRequest, TaxReturn } from "@/features/returns/types"

/** A return's form (TASK-F1002): the calculator's individual form, without levies and charges. */
export const returnSchema = individualSchema
  .pick({
    taxYear: true,
    income: true,
    deductions: true,
    annualRent: true,
    rentEvidence: true,
    credits: true,
  })
  .extend({ taxpayerId: z.string().min(1, "Choose the taxpayer") })
export type ReturnForm = z.infer<typeof returnSchema>

export function emptyReturn(taxpayerId = ""): ReturnForm {
  return {
    taxpayerId,
    taxYear: String(new Date().getFullYear() - 1),
    income: [{ label: "Salary", amount: "" }],
    deductions: [],
    annualRent: "",
    rentEvidence: false,
    credits: [],
  }
}

/** The form as the calculator asks it, for the "As declared" preview. */
export function toPreviewRequest(form: ReturnForm): IndividualRequest {
  return toIndividualRequest({
    ...form,
    levies: [],
    penalties: "",
    interest: "",
    arrears: "",
  })
}

export function toReturnRequest(form: ReturnForm): ReturnRequest {
  const r = toPreviewRequest(form)
  return {
    taxpayerId: form.taxpayerId,
    taxYear: r.taxYear,
    particulars: {
      income: r.income,
      deductions: r.deductions,
      annualRent: r.annualRent,
      rentEvidence: r.rentEvidence,
      credits: r.credits,
    },
  }
}

/** A saved return back into the form. */
export function returnToForm(r: TaxReturn): ReturnForm {
  const p = r.particulars
  return {
    taxpayerId: r.taxpayerId,
    taxYear: String(r.taxYear),
    income: p.income.map((l) => ({
      label: l.label,
      amount: formatAmount(l.amount.amount),
    })),
    deductions: p.deductions.map((d) => ({
      type: d.type,
      amount: formatAmount(d.amount.amount),
    })),
    annualRent: p.annualRent ? formatAmount(p.annualRent.amount) : "",
    rentEvidence: p.rentEvidence,
    credits: p.credits.map((c) => ({
      type: c.type,
      amount: formatAmount(c.amount.amount),
    })),
  }
}
