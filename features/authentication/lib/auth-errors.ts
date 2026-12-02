import { getLanguages } from "@/features/authentication/actions/session.actions"
import { unwrapAction } from "@/lib/api/action-result"
import type { ApiError } from "@/types/api"

/** The supported languages, for a query function (a refusal is thrown as its API error). */
export async function loadLanguages() {
  return unwrapAction(await getLanguages())
}

/** Server refusals that belong under one field of the change-password form. */
export const CHANGE_PASSWORD_FIELD_KEYS = {
  "auth.password.current-wrong": "currentPassword",
  "auth.password.too-short": "newPassword",
  "auth.password.same": "newPassword",
} as const

/** Server refusals that belong under one field of the reset-password form. */
export const RESET_PASSWORD_FIELD_KEYS = {
  "auth.password.too-short": "newPassword",
  "auth.password.same": "newPassword",
} as const

/** A reset link that no longer works: unknown, expired or already used. */
export function isDeadResetLink(error: ApiError): boolean {
  return error.messageKey === "auth.reset-token.invalid"
}

/**
 * Forgot-password answers the same whether or not the email is registered, so only a failure
 * to get an answer at all (no connection, a server fault) is worth telling the person about.
 */
export function forgotPasswordProblem(error: ApiError): string | null {
  const unanswered =
    error.status === 0 || error.status === 429 || error.status >= 500
  return unanswered ? error.message : null
}

/** A refused sign-in, worded for the person signing in (the "Signing in" mockups). */
export function signInRefusal(error: ApiError): {
  title: string
  body: string
  tone: "bad" | "warn"
} {
  switch (error.messageKey) {
    case "auth.credentials.invalid":
      return {
        title: "The email or password isn't right",
        body: "Check both and try again. Too many wrong tries lock the account for a while.",
        tone: "bad",
      }
    case "auth.account.locked":
      // The server's own sentence says how long the lock lasts.
      return {
        title: "This account is locked",
        body: error.message,
        tone: "warn",
      }
    case "auth.account.not-active":
      return {
        title: "This account isn't active",
        body: "Ask your administrator to reactivate it.",
        tone: "warn",
      }
  }
  if (error.status === 0)
    return {
      title: "Can't reach the server",
      body: "Check your connection, then try again.",
      tone: "bad",
    }
  if (error.status >= 500)
    return {
      title: "The server had a problem",
      body: "Try again in a moment.",
      tone: "bad",
    }
  return { title: "Not signed in", body: error.message, tone: "bad" }
}
