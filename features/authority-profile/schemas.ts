import { z } from "zod"

import type { AuthorityProfile } from "@/features/authority-profile/types"

const optional = z
  .string()
  .trim()
  .transform((value) => value || null)
export const authorityProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  shortName: z
    .string()
    .trim()
    .min(1, "Short name is required")
    .max(50, "Use at most 50 characters"),
  authorityCode: z
    .string()
    .trim()
    .max(50, "Use at most 50 characters")
    .transform((value) => value.toUpperCase() || null),
  stateCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}$/, "Use exactly two letters")
    .transform((value) => value.toUpperCase()),
  address: z.string().trim().min(1, "Address is required"),
  headName: z.string().trim().min(1, "Head name is required"),
  headTitle: z.string().trim().min(1, "Head title is required"),
  phone: optional,
  email: z
    .union([z.literal(""), z.string().trim().email("Enter a valid email")])
    .transform((value) => value || null),
  website: z
    .union([z.literal(""), z.url("Enter a valid URL")])
    .transform((value) => value || null),
})
export type AuthorityProfileInput = z.input<typeof authorityProfileSchema>
export type AuthorityProfileValues = z.infer<typeof authorityProfileSchema>

/** The form's values for a stored profile: an empty field is "" (the server sends null). */
export function authorityProfileToForm(
  profile: AuthorityProfile
): AuthorityProfileInput {
  return {
    name: profile.name ?? "",
    shortName: profile.shortName ?? "",
    authorityCode: profile.authorityCode ?? "",
    stateCode: profile.stateCode ?? "",
    address: profile.address ?? "",
    headName: profile.headName ?? "",
    headTitle: profile.headTitle ?? "",
    phone: profile.phone ?? "",
    email: profile.email ?? "",
    website: profile.website ?? "",
  }
}
