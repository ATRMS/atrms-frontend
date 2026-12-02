import { afterEach, describe, expect, it, vi } from "vitest"

import { authCookiesSecure } from "@/lib/config/cookies"

describe("session cookies over plain http", () => {
  afterEach(() => vi.unstubAllEnvs())

  it("are https-only in a production build", () => {
    vi.stubEnv("NODE_ENV", "production")
    expect(authCookiesSecure()).toBe(true)
  })

  it("can be allowed over http on an office network", () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("AUTH_COOKIE_SECURE", "false")
    expect(authCookiesSecure()).toBe(false)
  })

  it("are never https-only in development", () => {
    vi.stubEnv("NODE_ENV", "development")
    expect(authCookiesSecure()).toBe(false)
  })
})
