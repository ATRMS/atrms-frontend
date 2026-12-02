import { format, isValid, parseISO } from "date-fns"

/** A calendar date ("2026-11-25") as "25 Nov 2026"; anything unreadable is shown as it is. */
export function formatDay(value: string | null | undefined): string {
  if (!value) return "—"
  const parsed = parseISO(value)
  return isValid(parsed) ? format(parsed, "d MMM yyyy") : value
}
