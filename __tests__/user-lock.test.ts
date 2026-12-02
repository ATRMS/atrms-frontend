import { describe, expect, it } from "vitest"

import {
  isUserLocked,
  lockedUntilLabel,
} from "@/features/users/lib/user-display"

const now = new Date("2026-12-02T14:00:00")

describe("isUserLocked", () => {
  it("is locked while lockedUntil is in the future", () => {
    expect(isUserLocked("2026-12-02T14:10:00", now)).toBe(true)
  })

  it("isn't locked without lockedUntil, once it has passed, or when it's unreadable", () => {
    expect(isUserLocked(null, now)).toBe(false)
    expect(isUserLocked(undefined, now)).toBe(false)
    expect(isUserLocked("2026-12-02T13:59:00", now)).toBe(false)
    expect(isUserLocked("not a time", now)).toBe(false)
  })
})

describe("lockedUntilLabel", () => {
  it("shows only the time when the lock ends today", () => {
    expect(lockedUntilLabel("2026-12-02T14:15:00", now)).toBe(
      "Locked until 14:15"
    )
  })

  it("adds the date when it ends on another day", () => {
    expect(lockedUntilLabel("2026-12-03T00:05:00", now)).toBe(
      "Locked until 3 Dec 2026, 00:05"
    )
  })
})
