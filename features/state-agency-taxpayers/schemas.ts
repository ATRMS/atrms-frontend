import { z } from "zod"

/** Registering a State Agency: the agency from the directory, and where it is served. */
export const stateAgencyFormSchema = z.object({
  stateAgencyId: z.string().uuid("Select a State Agency"),
  taxOfficeId: z.string().uuid("Select a tax office"),
  lgaId: z.string().uuid("Select the LGA of the agency's address"),
  language: z.string().trim(),
})

export type StateAgencyFormInput = z.input<typeof stateAgencyFormSchema>
export type StateAgencyFormValues = z.infer<typeof stateAgencyFormSchema>

export const emptyStateAgencyForm: StateAgencyFormInput = {
  stateAgencyId: "",
  taxOfficeId: "",
  lgaId: "",
  language: "",
}
