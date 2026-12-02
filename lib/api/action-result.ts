import type { ApiError } from "@/types/api"

/**
 * What a server action hands back. Production builds replace the message of anything a server
 * action throws with a generic framework sentence, so actions return their refusal instead.
 */
export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError }

const unreachable: ApiError = {
  status: 0,
  error: "NetworkError",
  message: "We couldn't reach the server. Check your connection and try again.",
  timestamp: "",
  path: "",
  traceId: "",
  code: null,
  messageKey: null,
  fieldErrors: [],
}

/** An API error with only a message, for refusals the app makes itself (no request was sent). */
export function localError(
  message: string,
  messageKey: string | null = null
): ApiError {
  return { ...unreachable, error: "LocalError", message, messageKey }
}

/** The error for a request that never got an answer. */
export function unreachableError(): ApiError {
  return { ...unreachable, timestamp: new Date().toISOString() }
}

/**
 * The body of a refused request as an API error. A 5xx without a usable body gets a plain
 * sentence rather than "Request failed".
 */
export function apiErrorFromBody(status: number, body: unknown): ApiError {
  const o =
    typeof body === "object" && body !== null
      ? (body as Record<string, unknown>)
      : {}
  const message =
    typeof o.message === "string" && o.message
      ? o.message
      : status >= 500
        ? "The server had a problem. Try again in a moment."
        : "The request was refused. Try again."
  return {
    ...unreachable,
    status,
    error: typeof o.error === "string" ? o.error : "HttpError",
    message,
    timestamp: typeof o.timestamp === "string" ? o.timestamp : "",
    path: typeof o.path === "string" ? o.path : "",
    traceId: typeof o.traceId === "string" ? o.traceId : "",
    code: (typeof o.code === "string" ? o.code : null) as ApiError["code"],
    messageKey: typeof o.messageKey === "string" ? o.messageKey : null,
    fieldErrors: Array.isArray(o.fieldErrors) ? o.fieldErrors : [],
  }
}

/** The data of a result, or its API error thrown (for query and mutation functions). */
export function unwrapAction<T>(result: ActionResult<T>): T {
  if (result.ok) return result.data
  throw result.error
}
