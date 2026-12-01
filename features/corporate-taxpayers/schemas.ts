import { isValid, parse } from "date-fns"
import { z } from "zod"

const decimalAmount = /^\d+(\.\d{1,2})?$/
const isoDate = (v: string) => !v || isValid(parse(v, "yyyy-MM-dd", new Date()))
const optionalEmail = z
  .string()
  .trim()
  .refine(
    (v) => !v || z.string().email().safeParse(v).success,
    "Enter a valid email"
  )

export const directorSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required"),
  position: z.string().trim().min(1, "Position is required"),
  nin: z
    .string()
    .trim()
    .refine(
      (v) => !v || /^[0-9]{11}$/.test(v),
      "NIN must be exactly 11 digits"
    ),
  phone: z.string().trim(),
  email: optionalEmail,
  appointedOn: z.string().trim().refine(isoDate, "Invalid date"),
})

/** A corporate's particulars (TASK-F805); the same rules for a registration and an edit. */
export const corporateFormSchema = z.object({
  taxOfficeId: z.string().uuid("Select a tax office"),
  lgaId: z.string().uuid("Select the LGA of the registered address"),
  language: z.string().trim(),
  companyName: z.string().trim().min(1, "Company name is required"),
  cacNumber: z.string().trim().min(1, "CAC number is required"),
  businessRegistrationNumber: z.string().trim(),
  dateOfIncorporation: z.string().trim().refine(isoDate, "Invalid date"),
  companyType: z.enum([
    "",
    "LLC",
    "PLC",
    "PARTNERSHIP",
    "SOLE_PROPRIETORSHIP",
    "NGO",
    "GOVERNMENT",
  ]),
  businessLineId: z.string().uuid("Select a business line"),
  phone: z.string().trim(),
  email: optionalEmail,
  registeredAddress: z.string().trim().min(1, "Registered address is required"),
  operatingAddress: z.string().trim(),
  contactName: z.string().trim().min(1, "Contact person is required"),
  contactPhone: z.string().trim().min(1, "Contact phone is required"),
  contactEmail: optionalEmail,
  annualTurnover: z
    .string()
    .trim()
    .transform((s) => s.replace(/,/g, ""))
    .refine(
      (s) => !s || decimalAmount.test(s),
      "Enter an amount such as 50000000.00"
    ),
  employeeCount: z
    .string()
    .trim()
    .refine((s) => !s || /^\d+$/.test(s), "A whole number"),
  directors: z.array(directorSchema).min(1, "Add at least one director"),
})

export type CorporateFormInput = z.input<typeof corporateFormSchema>
export type CorporateFormValues = z.infer<typeof corporateFormSchema>
export type DirectorFormValues = z.infer<typeof directorSchema>

export const emptyDirector: DirectorFormValues = {
  fullName: "",
  position: "",
  nin: "",
  phone: "",
  email: "",
  appointedOn: "",
}

export const emptyCorporateForm: CorporateFormInput = {
  taxOfficeId: "",
  lgaId: "",
  language: "",
  companyName: "",
  cacNumber: "",
  businessRegistrationNumber: "",
  dateOfIncorporation: "",
  companyType: "",
  businessLineId: "",
  phone: "",
  email: "",
  registeredAddress: "",
  operatingAddress: "",
  contactName: "",
  contactPhone: "",
  contactEmail: "",
  annualTurnover: "",
  employeeCount: "",
  directors: [emptyDirector],
}
