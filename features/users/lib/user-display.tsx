"use client"

import {
  CircleCheckIcon,
  CircleMinusIcon,
  ClockIcon,
  LockIcon,
  type LucideIcon,
} from "lucide-react"
import type { VariantProps } from "class-variance-authority"

import type {
  RoleAssignment,
  UserAccountStatus,
  UserListItem,
} from "@/features/users/types"
import { Badge, badgeVariants } from "@/components/ui/badge"

export function formatUserFullName(
  user: Pick<UserListItem, "firstName" | "middleName" | "lastName">
): string {
  return [user.firstName, user.middleName, user.lastName]
    .filter(Boolean)
    .join(" ")
}

export function formatUserStatusLabel(status: UserAccountStatus): string {
  const lower = status.toLowerCase().replaceAll("_", " ")

  return lower.charAt(0).toUpperCase() + lower.slice(1)
}

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>

// A word and an icon for every status, never colour alone.
const userStatusBadge: Record<
  UserAccountStatus,
  { variant: BadgeVariant; icon: LucideIcon }
> = {
  ACTIVE: { variant: "success", icon: CircleCheckIcon },
  INACTIVE: { variant: "outline", icon: CircleMinusIcon },
  LOCKED: { variant: "destructive", icon: LockIcon },
  PENDING: { variant: "pending", icon: ClockIcon },
}

export function UserStatusBadge({ status }: { status: UserAccountStatus }) {
  const style = userStatusBadge[status] ?? userStatusBadge.INACTIVE
  return (
    <Badge variant={style.variant}>
      <style.icon data-icon="inline-start" />
      {formatUserStatusLabel(status)}
    </Badge>
  )
}

export function formatRoleLabel(code: string | null | undefined): string {
  const trimmedCode = code?.trim()
  if (!trimmedCode) return "—"

  return trimmedCode
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ")
}

/** The roles' names, for a list cell: "Registration Officer, Approving Officer". */
export function rolesSummary(
  roles: RoleAssignment[] | null | undefined
): string {
  if (!roles || roles.length === 0) return "—"
  return [
    ...new Set(roles.map((r) => r.roleName || formatRoleLabel(r.roleCode))),
  ].join(", ")
}

/** Where a role applies, given names for regions and offices. */
export function roleScopeLabel(
  r: RoleAssignment,
  names: { regions: Map<string, string>; offices: Map<string, string> }
): string {
  if (r.scopeType === "STATE") return "Whole state"
  const map = r.scopeType === "REGION" ? names.regions : names.offices
  const name = r.scopeId ? map.get(r.scopeId) : undefined
  return `${r.scopeType === "REGION" ? "Region" : "Office"}: ${name ?? r.scopeId ?? "—"}`
}

export function UserRoleBadge({ role }: { role: RoleAssignment }) {
  return (
    <Badge variant="outline" className="font-normal">
      {role.roleName || formatRoleLabel(role.roleCode)}
    </Badge>
  )
}
