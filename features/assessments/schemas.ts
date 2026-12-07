import { z } from "zod"

import { formatAmount, MONEY_INPUT, toAmount } from "@/lib/money"
import { individualSchema } from "@/features/tax-calculator/schemas"
import type {
  Assessment,
  ChangesRequest,
  InputsRequest,
} from "@/features/assessments/types"

const shape = individualSchema.shape
const money = shape.annualRent
const labelled = shape.income.element

/** An adjustment takes income off with a minus sign: "-100,000.00". */
const SIGNED = new RegExp(
  `^-?(${MONEY_INPUT.source.replaceAll("^", "").replaceAll("$", "")})$`
)

const adjustment = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Name the adjustment")
    .max(100, "At most 100 characters"),
  amount: z
    .string()
    .trim()
    .min(1, "Enter an amount")
    .refine(
      (v) => SIGNED.test(v),
      "Enter an amount like 600,000.00 or -100,000.00"
    ),
  reason: z
    .string()
    .trim()
    .min(1, "Give the reason")
    .max(500, "At most 500 characters"),
})

const credit = z.object({
  type: shape.credits.element.shape.type,
  amount: shape.credits.element.shape.amount,
  source: z.string(),
  sourceId: z.string().nullable(),
  evidenceAttachmentId: z.string().nullable(),
})

/** The assessment page's form (TASK-F1006): every tab, plus the header fields. */
export const assessmentSchema = z.object({
  filingDate: z.string(),
  fileNumber: z.string().trim().max(40, "At most 40 characters"),
  remarks: z.string().trim().max(2000, "At most 2,000 characters"),
  basis: z.string().trim(),
  income: shape.income,
  deductions: shape.deductions,
  annualRent: money,
  rentEvidence: z.boolean(),
  adjustments: z.array(adjustment).max(20),
  levies: shape.levies,
  penalties: z.array(labelled).max(20),
  interest: money,
  arrears: money,
  credits: z.array(credit).max(20),
})
export type AssessmentForm = z.infer<typeof assessmentSchema>

const show = (m: { amount: string } | null | undefined) =>
  m ? formatAmount(m.amount) : ""

/** A saved assessment into the form, amounts readable. */
export function assessmentToForm(a: Assessment): AssessmentForm {
  const i = a.inputs
  return {
    filingDate: a.filingDate ?? "",
    fileNumber: a.fileNumber ?? "",
    remarks: a.remarks ?? "",
    basis: a.basis ?? "",
    income: i.incomes.map((l) => ({ label: l.label, amount: show(l.amount) })),
    deductions: i.deductions.map((d) => ({
      type: d.type,
      amount: show(d.amount),
    })),
    annualRent: show(i.annualRent),
    rentEvidence: i.rentEvidence,
    adjustments: i.adjustments.map((x) => ({
      label: x.label,
      amount: x.amount.amount.startsWith("-")
        ? `-${formatAmount(x.amount.amount.slice(1))}`
        : formatAmount(x.amount.amount),
      reason: x.reason ?? "",
    })),
    levies: i.levies.map((l) => ({ label: l.label, amount: show(l.amount) })),
    penalties: i.penalties.map((l) => ({
      label: l.label,
      amount: show(l.amount),
    })),
    interest: show(i.interest),
    arrears: show(i.arrears),
    credits: i.credits.map((c) => ({
      type: c.type,
      amount: show(c.amount),
      source: c.source,
      sourceId: c.sourceId,
      evidenceAttachmentId: c.evidenceAttachmentId,
    })),
  }
}

const optional = (v: string) => (v.trim() === "" ? undefined : toAmount(v))
const text = (v: string) => (v.trim() === "" ? undefined : v.trim())

export function toInputsRequest(f: AssessmentForm): InputsRequest {
  return {
    incomes: f.income.map((l) => ({
      label: l.label,
      amount: toAmount(l.amount),
    })),
    deductions: f.deductions.map((d) => ({
      type: d.type,
      amount: toAmount(d.amount),
    })),
    annualRent: optional(f.annualRent),
    rentEvidence: f.rentEvidence,
    adjustments: f.adjustments.map((x) => ({
      label: x.label,
      amount: toAmount(x.amount),
      reason: x.reason,
    })),
    levies: f.levies.map((l) => ({
      label: l.label,
      amount: toAmount(l.amount),
    })),
    penalties: f.penalties.map((l) => ({
      label: l.label,
      amount: toAmount(l.amount),
    })),
    interest: optional(f.interest),
    arrears: optional(f.arrears),
    // The backend works the automatic credits out again; send what the officer sees.
    credits: f.credits.map((c) => ({
      type: c.type,
      amount: toAmount(c.amount),
      source: c.source,
      sourceId: c.sourceId ?? undefined,
      evidenceAttachmentId: c.evidenceAttachmentId ?? undefined,
    })),
  }
}

export function toChangesRequest(f: AssessmentForm): ChangesRequest {
  return {
    filingDate: text(f.filingDate),
    fileNumber: text(f.fileNumber),
    remarks: text(f.remarks),
    basis: text(f.basis),
    inputs: toInputsRequest(f),
  }
}
