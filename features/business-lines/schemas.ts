import { z } from "zod"
import { uuidSchema } from "@/lib/schemas/common"
import { masterDataCodeSchema } from "@/lib/validation/code"

export const businessLineSchema = z.object({
  code: masterDataCodeSchema,
  name: z.string().trim().min(1, "Name is required"),
  sectorId: uuidSchema,
})
export type BusinessLineInput = z.input<typeof businessLineSchema>
export type BusinessLineValues = z.infer<typeof businessLineSchema>
