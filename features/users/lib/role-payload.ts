import type { RoleAssignmentFormValues } from "@/features/users/schemas"
import type {
  RoleAssignment,
  RoleAssignmentPayload,
} from "@/features/users/types"

/** The form's roles as the backend takes them; a STATE role has no `scopeId`. */
export function toRolesPayload(
  roles: RoleAssignmentFormValues[]
): RoleAssignmentPayload[] {
  return roles.map((r) =>
    r.scopeType === "STATE"
      ? { roleCode: r.roleCode, scopeType: "STATE" }
      : { roleCode: r.roleCode, scopeType: r.scopeType, scopeId: r.scopeId }
  )
}

/** A user's roles as form rows. */
export function rolesToFormValues(
  roles: RoleAssignment[] | null | undefined
): RoleAssignmentFormValues[] {
  return (roles ?? []).map((r) => ({
    roleCode: r.roleCode,
    scopeType: r.scopeType,
    scopeId: r.scopeId ?? "",
  }))
}
