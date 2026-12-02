import { z } from "zod"

/**
 * A master-data code, checked in the form the way the server checks it (OrgStructureService
 * normalise: 1 to 20 capital letters, digits, hyphens or underscores). Lower case is accepted and
 * turned into capitals; spaces and other characters are refused under the field.
 */
export const MASTER_DATA_CODE = /^[A-Z0-9_-]{1,20}$/

export const masterDataCodeSchema = z
  .string()
  .trim()
  .min(1, "Code is required")
  .transform((value) => value.toUpperCase())
  .refine((value) => value.length <= 20, "Use 20 characters or fewer")
  .refine(
    (value) => value.length > 20 || MASTER_DATA_CODE.test(value),
    "Use capital letters, digits, hyphens or underscores, with no spaces"
  )
