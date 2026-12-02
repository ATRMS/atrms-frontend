import { describe, expect, it } from "vitest"

import {
  LOADER_CYCLE_MS,
  LOADER_MARK_COMPLETE_MS,
  loaderRemainingMs,
} from "@/components/brand/loader-timing"

describe("loaderRemainingMs", () => {
  it("waits for the rest of the drawing when the page is ready early", () => {
    expect(loaderRemainingMs(300)).toBe(LOADER_MARK_COMPLETE_MS - 300)
  })

  it("doesn't wait while the whole mark is held", () => {
    expect(loaderRemainingMs(LOADER_MARK_COMPLETE_MS)).toBe(0)
    expect(loaderRemainingMs(1400)).toBe(0)
  })

  it("waits for the next whole mark when it is fading or redrawing", () => {
    expect(loaderRemainingMs(1700)).toBe(100 + LOADER_MARK_COMPLETE_MS)
    expect(loaderRemainingMs(LOADER_CYCLE_MS + 200)).toBe(
      LOADER_MARK_COMPLETE_MS - 200
    )
  })

  it("doesn't wait when the loader isn't animating (reduced motion)", () => {
    expect(loaderRemainingMs(null)).toBe(0)
    expect(loaderRemainingMs(Number.NaN)).toBe(0)
  })
})
