import { z } from "zod"

/** Adding a profession: only its name; the server generates the code. */
export const professionCreateSchema = z.object({
  name: z.string().min(1, "Name is required").trim(),
})

export type ProfessionCreateFormValues = z.input<typeof professionCreateSchema>

export const professionEditSchema = z.object({
  name: z.string().min(1, "Name is required").trim(),
})

export type ProfessionEditFormValues = z.infer<typeof professionEditSchema>
