import { describe, expect, it } from "vitest"

import { breadcrumbsFor } from "@/lib/breadcrumbs"

const labels = (path: string) => breadcrumbsFor(path).map((c) => c.label)

describe("breadcrumbs (M6, M7)", () => {
  it("uses sentence-case names and skips segments with no page", () => {
    expect(labels("/admin/taxpayers/individuals")).toEqual([
      "Taxpayers",
      "Individual taxpayers",
    ])
    expect(labels("/admin/lgas")).toEqual(["LGAs"])
  })

  it("shows a record ID as Details and keeps readable codes", () => {
    expect(labels("/admin/users/6395cfb6-0581-401e-897b-8557a20421f6")).toEqual(
      ["Users", "Details"]
    )
    expect(labels("/admin/parameters/PIT_BANDS")).toEqual([
      "Statutory parameters",
      "PIT_BANDS",
    ])
    expect(labels("/admin/taxpayers/tax-id/PU-CRP-2026-000002-10")).toEqual([
      "Taxpayers",
      "PU-CRP-2026-000002-10",
    ])
  })

  it("links each crumb to its own address", () => {
    expect(breadcrumbsFor("/admin/taxpayers/corporates")[0].href).toBe(
      "/admin/taxpayers"
    )
  })
})
