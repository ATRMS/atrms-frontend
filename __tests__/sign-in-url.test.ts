import { describe, expect, it } from "vitest"

import { safeNext, signInUrl } from "@/lib/sign-in-url"

describe("signInUrl", () => {
  it("keeps the page to come back to", () => {
    expect(signInUrl("/admin/tax-offices?page=2")).toBe(
      "/login?next=%2Fadmin%2Ftax-offices%3Fpage%3D2"
    )
  })

  it("never wraps the sign-in page in itself", () => {
    expect(signInUrl("/login?next=%2Fadmin%2Ftax-offices")).toBe(
      "/login?next=%2Fadmin%2Ftax-offices"
    )
    expect(signInUrl("/login")).toBe("/login")
  })
})

describe("safeNext", () => {
  it("accepts a path on this site", () => {
    expect(safeNext("/admin/users")).toBe("/admin/users")
  })

  it("refuses other sites, the sign-in page and nothing", () => {
    expect(safeNext("//evil.example")).toBeNull()
    expect(safeNext("https://evil.example")).toBeNull()
    expect(safeNext("/login?next=%2Fadmin")).toBeNull()
    expect(safeNext(undefined)).toBeNull()
  })
})
