import { describe, expect, it, vi } from "vitest"

import {
  initialsOf,
  userDisplayName,
  userRoleLine,
} from "@/components/layout/user-menu"

vi.mock("@/features/authentication/actions/session.actions", () => ({
  updateLanguage: vi.fn(),
  getLanguages: vi.fn(),
  getAccessToken: vi.fn(),
  refreshAuthCookies: vi.fn(),
  logout: vi.fn(),
  getSession: vi.fn(),
}))

const role = (name: string) => ({
  id: name,
  code: name.toUpperCase(),
  name,
  scopeType: "OFFICE" as const,
  scopeId: "o1",
})
const user = (over = {}) => ({
  id: "u1",
  email: "adaeze@example.gov.ng",
  firstName: "Adaeze",
  lastName: "Okoro",
  roles: [],
  fullName: "Adaeze Okoro",
  roleScopes: [role("Registration Supervisor")],
  taxOffice: { id: "o1", name: "Ilorin West Office" },
  ...over,
})

describe("the person, top right", () => {
  it("shows their name, role and office", () => {
    expect(userDisplayName(user())).toBe("Adaeze Okoro")
    expect(userRoleLine(user())).toBe(
      "Registration Supervisor, Ilorin West Office"
    )
    expect(initialsOf("Adaeze Okoro")).toBe("AO")
  })

  it("counts further roles and leaves out a missing office", () => {
    const u = user({
      roleScopes: [role("Registration Officer"), role("Approving Officer")],
      taxOffice: null,
    })
    expect(userRoleLine(u)).toBe("Registration Officer +1")
  })

  it("falls back to the email when there is no name", () => {
    expect(
      userDisplayName(user({ fullName: "", firstName: "", lastName: "" }))
    ).toBe("adaeze@example.gov.ng")
  })
})
