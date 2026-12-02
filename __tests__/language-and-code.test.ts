import { describe, expect, it } from "vitest"

import { languageLabel } from "@/lib/language-label"
import { masterDataCodeSchema } from "@/lib/validation/code"

const languages = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "yo", name: "Yoruba", nativeName: "Yorùbá" },
]

describe("languageLabel", () => {
  it("shows the name, not the code", () => {
    expect(languageLabel("en", languages)).toBe("English")
  })

  it("adds the English name when the language's own name differs", () => {
    expect(languageLabel("yo", languages)).toBe("Yorùbá (Yoruba)")
  })

  it("falls back to the code, or a dash when there is none", () => {
    expect(languageLabel("ha", languages)).toBe("ha")
    expect(languageLabel("en", undefined)).toBe("en")
    expect(languageLabel(null, languages)).toBe("—")
  })
})

describe("masterDataCodeSchema", () => {
  it("accepts lower case and turns it into capitals", () => {
    expect(masterDataCodeSchema.parse(" ilorin-west_2 ")).toBe("ILORIN-WEST_2")
  })

  it("refuses spaces and other characters, as the server does", () => {
    const r = masterDataCodeSchema.safeParse("ILORIN WEST")
    expect(r.success).toBe(false)
    expect(r.error?.issues[0]?.message).toBe(
      "Use capital letters, digits, hyphens or underscores, with no spaces"
    )
    expect(masterDataCodeSchema.safeParse("A.B").success).toBe(false)
  })

  it("refuses an empty code and one over 20 characters", () => {
    expect(masterDataCodeSchema.safeParse("  ").error?.issues[0]?.message).toBe(
      "Code is required"
    )
    expect(
      masterDataCodeSchema.safeParse("A".repeat(21)).error?.issues[0]?.message
    ).toBe("Use 20 characters or fewer")
  })
})
