/**
 * The Atlas mark loader repeats a 1.8 s cycle (app/globals.css): it draws the left stroke, then the
 * right, then the land, holds the whole mark from 62% to 85% of the cycle, and fades out. The page
 * replaces it only while the whole mark is held, so the mark is always seen complete.
 */
export const LOADER_CYCLE_MS = 1800
export const LOADER_MARK_COMPLETE_MS = 1120
export const LOADER_MARK_FADES_MS = 1530

/** How much longer to show the loader, given how far its animation has run. */
export function loaderRemainingMs(elapsedMs: number | null): number {
  if (elapsedMs === null || !Number.isFinite(elapsedMs) || elapsedMs < 0)
    return 0
  const phase = elapsedMs % LOADER_CYCLE_MS
  if (phase < LOADER_MARK_COMPLETE_MS) return LOADER_MARK_COMPLETE_MS - phase
  if (phase <= LOADER_MARK_FADES_MS) return 0
  return LOADER_CYCLE_MS - phase + LOADER_MARK_COMPLETE_MS
}

/** How far the loader's animation inside `root` has run; null when it isn't animating (reduced motion). */
export function loaderElapsedMs(root: Element | null): number | null {
  if (!root || typeof root.getAnimations !== "function") return null
  const times = root
    .getAnimations({ subtree: true })
    .map((a) => Number(a.currentTime))
    .filter((t) => Number.isFinite(t))
  return times.length ? Math.max(...times) : null
}
