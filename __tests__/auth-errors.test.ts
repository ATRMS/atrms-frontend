import { describe, expect, it, vi } from "vitest"

import {
  CHANGE_PASSWORD_FIELD_KEYS,
  forgotPasswordProblem,
  isDeadResetLink,
} from "@/features/authentication/lib/auth-errors"
import {
  apiErrorFromBody,
  localError,
  unreachableError,
  unwrapAction,
} from "@/lib/api/action-result"
import { applyApiFieldErrors } from "@/lib/form-errors"

vi.mock("@/features/authentication/actions/session.actions", () => ({
  getLanguages: vi.fn(),
}))

const refusal = (status: number, messageKey: string, message: string) =>
  apiErrorFromBody(status, {
    status,
    error: "Unauthorized",
    message,
    traceId: "abc",
    messageKey,
    fieldErrors: [],
  })

describe("auth action results", () => {
  it("keeps the backend's refusal, key and reference", () => {
    const error = refusal(
      401,
      "auth.credentials.invalid",
      "Invalid credentials"
    )
    expect(error).toMatchObject({
      status: 401,
      message: "Invalid credentials",
      messageKey: "auth.credentials.invalid",
      traceId: "abc",
    })
  })

  it("gives a server fault without a body a plain sentence", () => {
    expect(apiErrorFromBody(502, "<html>Bad gateway</html>").message).toBe(
      "The server had a problem. Try again in a moment."
    )
    expect(unreachableError().status).toBe(0)
  })

  it("throws the API error itself from a failed result", () => {
    const error = localError("Your session has expired. Sign in again.")
    expect(() => unwrapAction({ ok: false, error })).toThrow(
      expect.objectContaining({ message: error.message })
    )
    expect(unwrapAction({ ok: true, data: 5 })).toBe(5)
  })

  it("puts a wrong current password under its field", () => {
    const setError = vi.fn()
    const error = refusal(
      400,
      "auth.password.current-wrong",
      "Current password is incorrect"
    )
    expect(
      applyApiFieldErrors(error, setError, CHANGE_PASSWORD_FIELD_KEYS)
    ).toBe(true)
    expect(setError).toHaveBeenCalledWith("currentPassword", {
      message: "Current password is incorrect",
      type: "server",
    })
  })

  it("recognises a dead reset link", () => {
    expect(
      isDeadResetLink(
        refusal(400, "auth.reset-token.invalid", "Invalid or expired")
      )
    ).toBe(true)
    expect(isDeadResetLink(refusal(400, "auth.password.too-short", "x"))).toBe(
      false
    )
  })

  it("only reports forgot-password failures that got no real answer", () => {
    expect(forgotPasswordProblem(unreachableError())).toMatch(
      /reach the server/
    )
    expect(forgotPasswordProblem(apiErrorFromBody(500, null))).toMatch(
      /server had a problem/
    )
    expect(
      forgotPasswordProblem(refusal(404, "auth.user.not-found", "Not found"))
    ).toBeNull()
  })
})
