import axios, {
  AxiosError,
  AxiosHeaders,
  type InternalAxiosRequestConfig,
} from "axios"

import {
  getAccessToken,
  refreshAuthCookies,
} from "@/features/authentication/actions/session.actions"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import { publicEnv, serverEnv } from "@/lib/config/env"
import { signInUrl } from "@/lib/sign-in-url"
import type { ApiError } from "@/types/api"

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean
}

const fallbackApiError: ApiError = {
  status: 0,
  error: "NetworkError",
  message: "Unable to reach the server. Please try again.",
  timestamp: new Date().toISOString(),
  path: "",
  traceId: "",
  code: null,
  messageKey: null,
  fieldErrors: [],
}

/**
 * The API error behind any thrown value. The response interceptor already rejects with one, so
 * an error that is already an `ApiError` is kept, not replaced by the generic message.
 */
export function normaliseError(error: unknown): ApiError {
  if (!axios.isAxiosError(error) && isApiError(error)) {
    return fromApiErrorBody(error)
  }

  if (!axios.isAxiosError(error)) {
    return {
      ...fallbackApiError,
      error: "UnexpectedError",
      message:
        error instanceof Error
          ? error.message
          : "An unexpected error occurred. Please try again.",
    }
  }

  const responseData = error.response?.data

  if (isApiError(responseData)) {
    return fromApiErrorBody(responseData)
  }

  return {
    ...fallbackApiError,
    status: error.response?.status ?? 0,
    error: error.code ?? "HttpError",
    message: error.message || fallbackApiError.message,
    path: error.config?.url ?? "",
  }
}

function resolveApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return serverEnv.apiBaseUrl || publicEnv.apiBaseUrl
  }

  return publicEnv.apiBaseUrl
}

export const apiClient = axios.create({
  baseURL: resolveApiBaseUrl() || undefined,
  headers: { "Content-Type": "application/json" },
  // withCredentials: true,
})

apiClient.interceptors.request.use(async (config) => {
  const token = await getAccessToken()

  if (token) {
    const headers = AxiosHeaders.from(config.headers)
    headers.set("Authorization", `Bearer ${token}`)
    config.headers = headers
  }

  return config
})

/**
 * Sends the browser to sign-in once, even when several requests on the page fail together, and
 * keeps the page to come back to.
 */
let sendingToSignIn = false
function sendToSignIn() {
  if (typeof window === "undefined" || sendingToSignIn) return
  sendingToSignIn = true
  window.location.href = signInUrl(
    `${window.location.pathname}${window.location.search}`
  )
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableRequestConfig | undefined
    const hasResponseBody =
      error.response?.data !== undefined &&
      error.response?.data !== null &&
      error.response?.data !== ""

    if (error.response?.status === 403 && !hasResponseBody) {
      await useAuthStore.getState().logout()

      if (typeof window !== "undefined") {
        sendToSignIn()
      }

      return Promise.reject(normaliseError(error))
    }

    if (error.response?.status === 401 && config && !config._retry) {
      config._retry = true

      try {
        const rotated = await refreshAuthCookies()

        if (!rotated) {
          throw new Error("Refresh failed")
        }

        return apiClient(config)
      } catch {
        await useAuthStore.getState().logout()

        if (typeof window !== "undefined") {
          sendToSignIn()
        }
      }
    }

    return Promise.reject(normaliseError(error))
  }
)

function fromApiErrorBody(
  body: Partial<ApiError> & Pick<ApiError, "status" | "message">
): ApiError {
  return {
    ...fallbackApiError,
    ...body,
    status: body.status,
    message: body.message,
    code: body.code ?? null,
    messageKey: body.messageKey ?? null,
    fieldErrors: Array.isArray(body.fieldErrors) ? body.fieldErrors : [],
  }
}

function isApiError(
  value: unknown
): value is Partial<ApiError> & Pick<ApiError, "status" | "message"> {
  return (
    typeof value === "object" &&
    value !== null &&
    "status" in value &&
    "message" in value
  )
}
