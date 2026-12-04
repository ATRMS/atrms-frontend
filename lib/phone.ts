/**
 * Nigerian phone numbers as people write them (demo feedback, 4 Dec 2026). The form keeps the
 * compact form, digits with an optional leading +, which is what the server stores and what duplicate
 * detection compares; the input shows it grouped.
 */

/** Digits only, with a leading + kept; anything else (spaces, dashes, brackets) dropped. */
export function compactPhone(value: string): string {
  const trimmed = value.trim()
  const digits = trimmed.replace(/\D/g, "")
  return trimmed.startsWith("+") ? `+${digits}` : digits
}

function groups(digits: string, sizes: number[]): string {
  const out: string[] = []
  let at = 0
  for (const size of sizes) {
    if (at >= digits.length) break
    out.push(digits.slice(at, at + size))
    at += size
  }
  if (at < digits.length) out.push(digits.slice(at))
  return out.join(" ")
}

/**
 * The number grouped for reading: `0803 123 4567` for a local number, `+234 803 123 4567` for an
 * international one. Other numbers are grouped in threes and fours as they are typed.
 */
export function formatPhone(value: string): string {
  const compact = compactPhone(value)
  if (compact.startsWith("+234")) {
    return `+234 ${groups(compact.slice(4), [3, 3, 4])}`.trimEnd()
  }
  if (compact.startsWith("+")) {
    return `+${groups(compact.slice(1), [3, 3, 3, 4])}`
  }
  if (compact.startsWith("0")) {
    return groups(compact, [4, 3, 4])
  }
  return groups(compact, [3, 3, 4])
}

/** The most digits a number can have: 11 for a local 0… number, 13 after a + for +234…, 15 otherwise. */
export function limitPhone(compact: string): string {
  if (compact.startsWith("+234")) return compact.slice(0, 14)
  if (compact.startsWith("+")) return compact.slice(0, 16)
  if (compact.startsWith("0")) return compact.slice(0, 11)
  return compact.slice(0, 15)
}
