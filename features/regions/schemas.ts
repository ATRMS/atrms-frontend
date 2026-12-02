import { z } from "zod"
import { masterDataCodeSchema } from "@/lib/validation/code"

export const regionFormSchema = z.object({
  code: masterDataCodeSchema,
  name: z.string().trim().min(1, "Name is required"),
  description: z
    .string()
    .trim()
    .max(500, "Use 500 characters or fewer")
    .optional(),
})

export type RegionFormValues = z.infer<typeof regionFormSchema>
export type RegionFormInputValues = z.input<typeof regionFormSchema>
