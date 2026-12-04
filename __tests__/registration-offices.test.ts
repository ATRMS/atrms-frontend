import { describe, expect, it } from "vitest"

import type { MeRole } from "@/features/authentication/types"
import { officesInScope } from "@/features/taxpayers/lib/registration-offices"

const offices = [
  { id: "o-ikot", name: "Ikot Ekpene", regionId: "r-north" },
  { id: "o-uyo", name: "Uyo", regionId: "r-south" },
  { id: "o-abak", name: "Abak", regionId: "r-north" },
]

function role(scopeType: MeRole["scopeType"], scopeId: string | null): MeRole {
  return {
    id: "x",
    code: "REG_OFFICER",
    name: "Registration Officer",
    scopeType,
    scopeId,
  }
}

const ids = (list: { id: string }[]) => list.map((o) => o.id)

describe("officesInScope", () => {
  it("offers every office, by name, to a state-wide role", () => {
    expect(ids(officesInScope(offices, [role("STATE", null)]))).toEqual([
      "o-abak",
      "o-ikot",
      "o-uyo",
    ])
  })

  it("offers only the office an office-scoped role names", () => {
    expect(ids(officesInScope(offices, [role("OFFICE", "o-uyo")]))).toEqual([
      "o-uyo",
    ])
  })

  it("offers the offices in a region-scoped role's region", () => {
    expect(ids(officesInScope(offices, [role("REGION", "r-north")]))).toEqual([
      "o-abak",
      "o-ikot",
    ])
  })

  it("keeps a record's current office even when it is outside the scope", () => {
    expect(
      ids(officesInScope(offices, [role("OFFICE", "o-uyo")], "o-abak"))
    ).toEqual(["o-abak", "o-uyo"])
  })
})
