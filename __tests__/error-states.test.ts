import { describe, expect, it, vi } from "vitest"
import { z } from "zod"

import { describeError, errorText } from "@/lib/api/describe-error"
import { applyApiFieldErrors, defaultFieldForKey } from "@/lib/form-errors"
import type { ApiError } from "@/types/api"

vi.mock("@/features/authentication/actions/session.actions", () => ({
  getAccessToken: vi.fn(),
  refreshAuthCookies: vi.fn(),
  logout: vi.fn(),
  getSession: vi.fn(),
}))

const apiError = (over: Partial<ApiError>): ApiError => ({
  status: 400,
  error: "Bad Request",
  message: "Refused",
  timestamp: "",
  path: "",
  traceId: "t-1",
  code: null,
  messageKey: null,
  fieldErrors: [],
  ...over,
})

describe("describeError (S1, M10)", () => {
  it("tells offline, no permission and a server fault apart", () => {
    expect(describeError(apiError({ status: 0 }), "tax offices")).toMatchObject(
      {
        kind: "offline",
        title: "Can't reach the server",
      }
    )
    expect(
      describeError(apiError({ status: 403 }), "tax offices")
    ).toMatchObject({
      kind: "forbidden",
      message: expect.stringContaining("see tax offices"),
    })
    expect(
      describeError(apiError({ status: 500 }), "tax offices")
    ).toMatchObject({
      kind: "server",
      title: "Couldn't load tax offices",
      traceId: "t-1",
    })
  })

  it("keeps the server's own reason for a refusal", () => {
    const refusal = apiError({ status: 409, message: "Code is already in use" })
    expect(describeError(refusal).message).toBe("Code is already in use")
    expect(errorText(refusal)).toBe("Code is already in use")
    expect(errorText(apiError({ status: 0 }))).toMatch(
      /^Can't reach the server\./
    )
  })
})

describe("server refusals in forms (S6)", () => {
  it("puts a taken code, email or staff ID under its field by default", () => {
    expect(defaultFieldForKey("master-data.profession.code-taken")).toBe("code")
    expect(defaultFieldForKey("master-data.code.invalid")).toBe("code")
    expect(defaultFieldForKey("user.email.taken")).toBe("email")
    expect(defaultFieldForKey("user.staff-id.taken")).toBe("staffId")
    const setError = vi.fn()
    const placed = applyApiFieldErrors(
      apiError({
        messageKey: "user.email.taken",
        message: "Email already in use",
      }),
      setError,
      {},
      ["email", "fullName"]
    )
    expect(placed).toBe(true)
    expect(setError).toHaveBeenCalledWith("email", {
      message: "Email already in use",
      type: "server",
    })
  })

  it("leaves an error about a field the form doesn't have for the top", () => {
    const setError = vi.fn()
    const placed = applyApiFieldErrors(
      apiError({
        fieldErrors: [
          { field: "documentTypes", messageKey: "x", message: "must list one" },
        ],
      }),
      setError,
      {},
      ["code", "title"]
    )
    expect(placed).toBe(false)
    expect(setError).not.toHaveBeenCalled()
  })

  it("leaves a refusal with no field for the top", () => {
    expect(
      applyApiFieldErrors(apiError({ status: 500 }), vi.fn(), {}, ["code"])
    ).toBe(false)
  })
})

describe("plain validation messages (S5)", () => {
  const first = (schema: z.ZodType, value: unknown) =>
    schema.safeParse(value).error?.issues[0]?.message

  it("words the library's rules plainly", () => {
    expect(first(z.string().uuid(), "")).toBe("Choose an option")
    expect(first(z.string().uuid(), "abc")).toBe(
      "Choose an option from the list"
    )
    expect(first(z.string().min(2), "a")).toBe("Use at least 2 characters")
    expect(first(z.string().min(1), "")).toBe("This field is required")
    expect(first(z.number().min(3), 1)).toBe("Enter 3 or more")
    expect(first(z.number().max(10), 11)).toBe("Enter 10 or less")
    expect(first(z.string(), undefined)).toBe("This field is required")
    expect(first(z.string().email(), "x")).toBe("Enter a valid email address")
    expect(first(z.enum(["A", "B"]), "C")).toBe("Choose one of the options")
  })

  it("keeps a message written on the rule", () => {
    expect(first(z.string().uuid("Choose a currency"), "")).toBe(
      "Choose a currency"
    )
  })
})
