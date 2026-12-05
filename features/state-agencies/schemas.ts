import { z } from "zod"
import { masterDataCodeSchema } from "@/lib/validation/code"
const optionalText = z
  .string()
  .trim()
  .transform((value) => value || null)
export const stateAgencySchema = z.object({
  code: masterDataCodeSchema,
  name: z.string().trim().min(1, "Name is required"),
  initials: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase())
    .refine(
      (value) => value === "" || /^[A-Z0-9]{2,10}$/.test(value),
      "Use 2 to 10 capital letters or digits, such as MOF"
    )
    .transform((value) => value || null),
  accountingOfficer: optionalText,
  address: optionalText,
  phone: optionalText,
  email: z
    .union([z.literal(""), z.email("Enter a valid email")])
    .transform((value) => value || null),
})
export type StateAgencyInput = z.input<typeof stateAgencySchema>
export type StateAgencyValues = z.infer<typeof stateAgencySchema>
