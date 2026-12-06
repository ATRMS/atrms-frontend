import { z } from "zod"

import type { ValueType } from "@/features/parameters/types"

const isNumber = (v: string) => v.trim() !== "" && Number.isFinite(Number(v))

/**
 * What's wrong with a set of tax bands, or null. Rates are stored as fractions ("0.07") and
 * entered as percentages; every band but the last has an upper limit, each above the one before.
 */
export function bandsProblem(json: string): string | null {
  let bands: { upTo: string | null; rate: string }[]
  try {
    bands = JSON.parse(json)
  } catch {
    return "Enter the bands again"
  }
  if (!Array.isArray(bands) || bands.length === 0)
    return "Add at least one band"
  let previous = 0
  for (const [i, band] of bands.entries()) {
    const n = i + 1
    if (band.rate === "" || !isNumber(band.rate))
      return `Enter the rate for band ${n}`
    const rate = Number(band.rate)
    if (rate < 0 || rate > 1) return `Band ${n}: enter a rate from 0 to 100%`
    if (i === bands.length - 1) break
    if (band.upTo === null || !isNumber(band.upTo))
      return `Enter the upper limit for band ${n}`
    if (Number(band.upTo) <= previous)
      return `Band ${n}: the upper limit must be above the band before`
    previous = Number(band.upTo)
  }
  return null
}

/** The value rule for each kind of parameter. An empty value is never read as 0. */
function valueRule(valueType: ValueType) {
  const value = z.string().trim().min(1, "Enter a value")
  switch (valueType) {
    case "AMOUNT":
      return value.refine(
        (v) => isNumber(v) && Number(v) >= 0,
        "Enter an amount of 0 or more"
      )
    case "RATE":
      return value.refine(
        (v) => isNumber(v) && Number(v) >= 0 && Number(v) <= 100,
        "Enter a percentage from 0 to 100"
      )
    case "DAYS":
      return value.refine(
        (v) => isNumber(v) && Number.isInteger(Number(v)) && Number(v) >= 0,
        "Enter a whole number of days"
      )
    case "DAY_OF_MONTH":
      return value.refine(
        (v) =>
          isNumber(v) &&
          Number.isInteger(Number(v)) &&
          Number(v) >= 1 &&
          Number(v) <= 31,
        "Enter a day of the month, from 1 to 31"
      )
    case "DAY_OF_YEAR":
      return value.regex(
        /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
        "Use MM-DD, for example 03-31"
      )
    case "YES_NO":
      return value.refine(
        (v) => v === "true" || v === "false",
        "Choose Yes or No"
      )
    case "BANDS":
      return value.superRefine((v, ctx) => {
        const problem = bandsProblem(v)
        if (problem) ctx.addIssue({ code: "custom", message: problem })
      })
  }
}

export function parameterProposalSchema(valueType: ValueType) {
  return z.object({
    value: valueRule(valueType),
    effectiveFrom: z.string().min(1, "Choose the date it takes effect"),
    sourceReference: z.string().trim(),
  })
}

export type ParameterProposalValues = z.infer<
  ReturnType<typeof parameterProposalSchema>
>

/** Server refusals that belong under one field of the proposal form. */
export const PARAMETER_FIELD_KEYS = {
  "master-data.parameter.value-invalid": "value",
  "master-data.parameter.source-required": "sourceReference",
  "master-data.parameter.overlaps": "effectiveFrom",
} as const
