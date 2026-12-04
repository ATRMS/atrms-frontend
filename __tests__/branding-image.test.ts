import { describe, expect, it } from "vitest"

import { brandingImageSrc } from "@/features/authority-profile/lib/branding-image"

describe("branding image address", () => {
  it("puts the API's path on the API's own address", () => {
    expect(
      brandingImageSrc(
        "/api/v1/public/branding/logo?v=abc",
        "http://192.168.1.30:8080/api/v1"
      )
    ).toBe("http://192.168.1.30:8080/api/v1/public/branding/logo?v=abc")
  })

  it("keeps a full address as it is", () => {
    expect(
      brandingImageSrc("https://files.example/logo.png", "http://api/api/v1")
    ).toBe("https://files.example/logo.png")
  })

  it("keeps the path when the API is on the same address as the app", () => {
    expect(brandingImageSrc("/api/v1/public/branding/logo", "/api/v1")).toBe(
      "/api/v1/public/branding/logo"
    )
  })
})
