/**
 * Where to send someone whose session has ended, so they come back to the same page after signing
 * in. A path that is already the sign-in page is kept as it is, so a second expired request on the
 * same page can't wrap it again (/login?next=/login?next=…).
 */
export function signInUrl(path: string): string {
  if (path === "/login" || path.startsWith("/login?")) return path
  return `/login?next=${encodeURIComponent(path)}`
}

/** The page to open after signing in: a path on this site, never the sign-in page itself. */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null
  if (next === "/login" || next.startsWith("/login?")) return null
  return next
}
