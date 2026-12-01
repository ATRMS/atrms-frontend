import { describe, expect, it } from "vitest"

import { rolesSummary, roleScopeLabel } from "@/features/users/lib/user-display"
import {
  rolesToFormValues,
  toRolesPayload,
} from "@/features/users/lib/role-payload"
import {
  createUserFormSchema,
  emptyRoleAssignment,
} from "@/features/users/schemas"
import type { RoleAssignment } from "@/features/users/types"

const OFFICE = "46c38135-1111-4111-8111-111111111111"

describe("user roles", () => {
  it("sends a STATE role without a scope and an office role with it", () => {
    expect(
      toRolesPayload([
        {
          roleCode: "STATE_SYSTEM_ADMIN",
          scopeType: "STATE",
          scopeId: "left over",
        },
        {
          roleCode: "REGISTRATION_OFFICER",
          scopeType: "OFFICE",
          scopeId: OFFICE,
        },
      ])
    ).toEqual([
      { roleCode: "STATE_SYSTEM_ADMIN", scopeType: "STATE" },
      {
        roleCode: "REGISTRATION_OFFICER",
        scopeType: "OFFICE",
        scopeId: OFFICE,
      },
    ])
  })

  it("needs at least one role, and a place for a region or office role", () => {
    const base = {
      title: "__none__" as const,
      firstName: "Ada",
      middleName: "",
      lastName: "Obi",
      staffId: "",
      email: "ada@example.gov.ng",
      username: "",
      phone: "",
      taxOfficeId: "__none__",
    }
    expect(createUserFormSchema.safeParse({ ...base, roles: [] }).success).toBe(
      false
    )
    const r = createUserFormSchema.safeParse({
      ...base,
      roles: [
        {
          ...emptyRoleAssignment,
          roleCode: "REGISTRATION_OFFICER",
          scopeType: "OFFICE",
        },
      ],
    })
    expect(
      r.success ? [] : r.error.issues.map((i) => i.path.join("."))
    ).toEqual(["roles.0.scopeId"])
  })

  it("shows every role, and where each applies", () => {
    const roles: RoleAssignment[] = [
      {
        roleCode: "REGISTRATION_OFFICER",
        roleName: "Registration Officer",
        scopeType: "OFFICE",
        scopeId: OFFICE,
      },
      {
        roleCode: "APPROVING_OFFICER",
        roleName: "Approving Officer",
        scopeType: "STATE",
        scopeId: null,
      },
    ]
    expect(rolesSummary(roles)).toBe("Registration Officer, Approving Officer")
    const names = {
      regions: new Map<string, string>(),
      offices: new Map([[OFFICE, "Ikeja"]]),
    }
    expect(roleScopeLabel(roles[0], names)).toBe("Office: Ikeja")
    expect(roleScopeLabel(roles[1], names)).toBe("Whole state")
    expect(rolesToFormValues(roles)[1]).toEqual({
      roleCode: "APPROVING_OFFICER",
      scopeType: "STATE",
      scopeId: "",
    })
  })
})
