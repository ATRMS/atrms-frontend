import { z } from "zod"

import { uuidSchema } from "@/lib/schemas/common"
import { masterDataCodeSchema } from "@/lib/validation/code"

export const taxOfficeFormSchema = z.object({
  code: masterDataCodeSchema,
  name: z.string().min(1, "Name is required").trim(),
  regionId: uuidSchema,
  address: z.string().min(1, "Address is required").trim(),
  phone: z.string().min(1, "Phone is required").trim(),
  email: z.string().trim().email("Enter a valid email"),
})

export type TaxOfficeFormValues = z.infer<typeof taxOfficeFormSchema>
export type TaxOfficeFormInputValues = z.input<typeof taxOfficeFormSchema>
