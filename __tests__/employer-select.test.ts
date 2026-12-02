import { beforeEach, describe, expect, it, vi } from "vitest"

import { fetchTaxpayers } from "@/features/taxpayers/api/taxpayers-api"
import {
  employerLabel,
  loadEmployerOptions,
} from "@/features/taxpayers/lib/employer-select"
import { taxIdHref } from "@/features/taxpayers/lib/taxpayer-display"

vi.mock("@/features/taxpayers/api/taxpayers-api", () => ({
  fetchTaxpayers: vi.fn(),
}))

const page = (rows: { displayName: string; taxId: string | null }[]) => ({
  status: 200,
  data: rows,
  meta: { page: 0, size: 10, total: rows.length },
})

describe("the employer picker (TASK-F812)", () => {
  beforeEach(() => vi.mocked(fetchTaxpayers).mockReset())

  it("searches active companies and State Agencies, merged by name, valued by Tax ID", async () => {
    vi.mocked(fetchTaxpayers)
      .mockResolvedValueOnce(
        page([
          { displayName: "Zenith Ltd", taxId: "PU-CRP-2026-000002-10" },
        ]) as never
      )
      .mockResolvedValueOnce(
        page([
          {
            displayName: "Ministry of Finance",
            taxId: "PU-AGY-2026-000001-11",
          },
        ]) as never
      )
    const options = await loadEmployerOptions("  min ")
    expect(vi.mocked(fetchTaxpayers).mock.calls.map(([p]) => p)).toEqual([
      {
        page: 0,
        size: 10,
        search: "min",
        category: "CORPORATE",
        status: "ACTIVE",
      },
      {
        page: 0,
        size: 10,
        search: "min",
        category: "STATE_AGENCY",
        status: "ACTIVE",
      },
    ])
    expect(options).toEqual([
      {
        value: "PU-AGY-2026-000001-11",
        label: "Ministry of Finance — PU-AGY-2026-000001-11",
      },
      {
        value: "PU-CRP-2026-000002-10",
        label: "Zenith Ltd — PU-CRP-2026-000002-10",
      },
    ])
  })

  it("skips a row without a Tax ID", async () => {
    vi.mocked(fetchTaxpayers).mockResolvedValue(
      page([{ displayName: "Pending Ltd", taxId: null }]) as never
    )
    expect(await loadEmployerOptions("")).toEqual([])
  })

  it("names the employer and links a Tax ID through the lookup", () => {
    expect(employerLabel({ taxId: "T-1", name: "Zenith Ltd" })).toBe(
      "Zenith Ltd — T-1"
    )
    expect(employerLabel(null)).toBeUndefined()
    expect(taxIdHref("PU-CRP-2026-000002-10")).toBe(
      "/admin/taxpayers/tax-id/PU-CRP-2026-000002-10"
    )
  })
})
