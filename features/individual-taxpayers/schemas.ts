import { differenceInYears, isValid, parse } from "date-fns"
import { z } from "zod"

const elevenDigits = /^[0-9]{11}$/
/** A naira amount as the backend takes it: digits, optionally with kobo. */
const decimalAmount = /^\d+(\.\d{1,2})?$/

function optionalElevenDigits(field: string) {
  return z
    .string()
    .trim()
    .refine(
      (v) => !v || elevenDigits.test(v),
      `${field} must be exactly 11 digits`
    )
}

/**
 * The particulars of an individual (TASK-F804). The same rules apply to a new registration and
 * to an edit, because the backend checks the merged result against them.
 */
export const individualFormSchema = z
  .object({
    taxOfficeId: z.string().uuid("Select a tax office"),
    lgaId: z.string().uuid("Select the LGA of the address"),
    language: z.string().trim(),
    firstName: z.string().trim().min(1, "First name is required"),
    middleName: z.string().trim(),
    lastName: z.string().trim().min(1, "Last name is required"),
    dateOfBirth: z
      .string()
      .trim()
      .refine(
        (v) => !v || isValid(parse(v, "yyyy-MM-dd", new Date())),
        "Invalid date"
      ),
    gender: z.enum(["", "MALE", "FEMALE", "OTHER"]),
    maritalStatus: z.enum(["", "SINGLE", "MARRIED", "DIVORCED", "WIDOWED"]),
    nationality: z.string().trim(),
    nin: z.string().trim().regex(elevenDigits, "NIN must be exactly 11 digits"),
    bvn: optionalElevenDigits("BVN"),
    phone: z.string().trim().min(1, "Phone is required"),
    email: z
      .string()
      .trim()
      .refine(
        (v) => !v || z.string().email().safeParse(v).success,
        "Enter a valid email"
      ),
    address: z.string().trim().min(1, "Address is required"),
    lgaOfOrigin: z.string().trim(),
    stateOfOrigin: z.string().trim(),
    professionId: z.string().uuid("Select a profession"),
    employerTaxId: z.string().trim(),
    annualIncome: z
      .string()
      .trim()
      .transform((s) => s.replace(/,/g, ""))
      .refine(
        (s) => !s || decimalAmount.test(s),
        "Enter an amount such as 3600000.00"
      ),
  })
  .superRefine((data, ctx) => {
    if (!data.dateOfBirth) return
    const dob = parse(data.dateOfBirth, "yyyy-MM-dd", new Date())
    if (isValid(dob) && differenceInYears(new Date(), dob) < 16) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Taxpayer must be at least 16 years old",
        path: ["dateOfBirth"],
      })
    }
  })

export type IndividualFormInput = z.input<typeof individualFormSchema>
export type IndividualFormValues = z.infer<typeof individualFormSchema>

export const emptyIndividualForm: IndividualFormInput = {
  taxOfficeId: "",
  lgaId: "",
  language: "",
  firstName: "",
  middleName: "",
  lastName: "",
  dateOfBirth: "",
  gender: "",
  maritalStatus: "",
  nationality: "Nigerian",
  nin: "",
  bvn: "",
  phone: "",
  email: "",
  address: "",
  lgaOfOrigin: "",
  stateOfOrigin: "",
  professionId: "",
  employerTaxId: "",
  annualIncome: "",
}
