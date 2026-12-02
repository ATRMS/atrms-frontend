import { normaliseError } from "@/lib/api/client"
import type { ApiError } from "@/types/api"

/** An error worded for a person: a short title, a sentence, and the server's reference. */
export type ErrorView = {
  kind:
    | "offline"
    | "signed-out"
    | "forbidden"
    | "not-found"
    | "server"
    | "refused"
  title: string
  message: string
  traceId: string
}

/**
 * The one wording for a failed request. `what` names what was being loaded ("tax offices");
 * without it the title speaks of an action.
 */
export function describeError(caught: unknown, what?: string): ErrorView {
  const error: ApiError = normaliseError(caught)
  const traceId = error.traceId ?? ""
  const loading = what ? `Couldn't load ${what}` : "That didn't work"

  if (error.status === 0) {
    return {
      kind: "offline",
      title: "Can't reach the server",
      message: "Check your connection, then try again.",
      traceId,
    }
  }
  if (error.status === 401) {
    return {
      kind: "signed-out",
      title: "Your session has ended",
      message: "Sign in again to continue.",
      traceId,
    }
  }
  if (error.status === 403) {
    return {
      kind: "forbidden",
      title: "You don't have permission",
      message: what
        ? `Your role doesn't allow you to see ${what}. Ask an administrator if you need it.`
        : "Your role doesn't allow this. Ask an administrator if you need it.",
      traceId,
    }
  }
  if (error.status === 404) {
    return {
      kind: "not-found",
      title: "Not found",
      message: error.message,
      traceId,
    }
  }
  if (error.status >= 500) {
    return {
      kind: "server",
      title: loading,
      message:
        "The server had a problem. Try again in a moment; if it keeps happening, report the reference below.",
      traceId,
    }
  }
  return { kind: "refused", title: loading, message: error.message, traceId }
}

/** One line for a toast: the server's own reason, or the plain wording when it has none. */
export function errorText(caught: unknown): string {
  const view = describeError(caught)
  return view.kind === "refused" || view.kind === "not-found"
    ? view.message
    : `${view.title}. ${view.message}`
}
