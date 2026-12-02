"use server"

import type { AuthSessionPayload } from "@/features/authentication/types"

import {
  AuthRequestError,
  changePasswordRequest,
  fetchLanguages,
  forgotPasswordRequest,
  loginRequest,
  logoutUpstreamRequest,
  readSessionFromCookieJar,
  resetPasswordRequest,
  refreshTokensRequest,
  ensureAuthCookiesValid,
  updateLanguageRequest,
} from "@/features/authentication/actions/auth-requests"
import type { LanguagesResponse } from "@/features/authentication/types"
import { localError, type ActionResult } from "@/lib/api/action-result"
import {
  applyAccessCookies,
  authCookiesSecure,
  clearAuthCookies,
  getAccessTokenFromCookies,
  getRefreshTokenFromCookies,
} from "@/lib/config/cookies"
import { cookies } from "next/headers"

const SESSION_EXPIRED = "Your session has expired. Sign in again."

/** Runs a request and returns its refusal rather than throwing it (see ActionResult). */
async function attempt<T>(run: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await run() }
  } catch (error) {
    if (error instanceof AuthRequestError) {
      return { ok: false, error: error.apiError }
    }
    console.error("Unexpected failure in an auth action", error)
    return {
      ok: false,
      error: localError("Something unexpected went wrong. Try again."),
    }
  }
}

export async function login(
  email: string,
  password: string
): Promise<ActionResult<AuthSessionPayload>> {
  const trimmed = email.trim()

  if (!trimmed || !password) {
    return { ok: false, error: localError("Enter your email and password.") }
  }

  return attempt(() => loginRequest(trimmed, password))
}

export async function setPreLoginLanguage(language: string): Promise<void> {
  const allowed = ["en", "ha", "ig", "pcm", "yo"]
  if (!allowed.includes(language)) return

  const store = await cookies()
  store.set("atrms_lang", language, {
    httpOnly: true,
    secure: authCookiesSecure(),
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
}

export async function requestPasswordReset(
  email: string
): Promise<ActionResult<null>> {
  return attempt(async () => {
    await forgotPasswordRequest(email.trim())
    return null
  })
}

export async function resetPassword(payload: {
  userId: string
  token: string
  newPassword: string
}): Promise<ActionResult<null>> {
  return attempt(async () => {
    await resetPasswordRequest(payload)
    return null
  })
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<ActionResult<AuthSessionPayload>> {
  const session = await readSessionFromCookieJar()
  const accessToken = await getAccessToken()

  if (!session || !accessToken) {
    return { ok: false, error: localError(SESSION_EXPIRED) }
  }

  return attempt(async () => {
    await changePasswordRequest(accessToken, currentPassword, newPassword)
    return loginRequest(session.user.email, newPassword)
  })
}

export async function getLanguages(): Promise<ActionResult<LanguagesResponse>> {
  const accessToken = await getAccessToken()
  if (!accessToken) return { ok: false, error: localError(SESSION_EXPIRED) }
  return attempt(() => fetchLanguages(accessToken))
}

export async function updateLanguage(
  language: string
): Promise<ActionResult<null>> {
  const accessToken = await getAccessToken()
  if (!accessToken) return { ok: false, error: localError(SESSION_EXPIRED) }

  return attempt(async () => {
    await updateLanguageRequest(accessToken, language)
    await setPreLoginLanguage(language)
    return null
  })
}

export async function logout(): Promise<void> {
  const store = await cookies()
  const access = getAccessTokenFromCookies(store)
  const refresh = getRefreshTokenFromCookies(store)

  if (access && refresh) {
    await logoutUpstreamRequest(access, refresh)
  }

  clearAuthCookies(store)
}

export async function getSession(): Promise<AuthSessionPayload | null> {
  return readSessionFromCookieJar()
}

/** HttpOnly access token for Axios `Authorization` (may refresh cookies first). */
export async function getAccessToken(): Promise<string | null> {
  const ok = await ensureAuthCookiesValid()
  if (!ok) return null

  const store = await cookies()

  return getAccessTokenFromCookies(store) ?? null
}

/** Force refresh rotation (e.g. after upstream `401`). */
export async function refreshAuthCookies(): Promise<boolean> {
  const store = await cookies()
  const refresh = getRefreshTokenFromCookies(store)

  if (!refresh) {
    clearAuthCookies(store)
    return false
  }

  try {
    const auth = await refreshTokensRequest(refresh)
    applyAccessCookies(store, auth)
    return true
  } catch {
    clearAuthCookies(store)
    return false
  }
}
