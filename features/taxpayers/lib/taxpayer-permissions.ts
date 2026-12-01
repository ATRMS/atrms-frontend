import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import type { RegistrationStatus } from "@/features/taxpayers/types"

/**
 * Who may open the edit form: an approved taxpayer needs taxpayer:update; a returned registration
 * is changed by the officer who captured it (taxpayer:create; the server checks it is them). A
 * pending, rejected or cancelled registration can't be changed.
 */
export function canEditTaxpayer(
  registrationStatus: RegistrationStatus,
  can: (permission: string) => boolean
): boolean {
  if (registrationStatus === "APPROVED")
    return can(PermissionCodes.taxpayerUpdate)
  if (registrationStatus === "RETURNED")
    return can(PermissionCodes.taxpayerCreate)
  return false
}
