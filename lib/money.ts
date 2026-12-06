/**
 * Money as the backend sends it: a decimal string with two decimals and its currency (TASK-F900).
 * Amounts are never turned into JavaScript numbers: the backend has done every sum, and a number
 * would lose kobo on large amounts. These helpers only regroup the string's digits.
 */
export interface Money {
  amount: string
  currency: "NGN"
}

/** A balance's standing: credits less debits, negative when the taxpayer owes. */
export type Standing = "OWING" | "IN_CREDIT" | "CLEAR"

const DECIMAL = /^(-)?(\d+)(?:\.(\d+))?$/

function groupDigits(whole: string): string {
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}

/** "1100040.00" → "1,100,040.00": a decimal string with separators, no currency sign. */
export function formatAmount(amount: string | null | undefined): string {
  if (amount === null || amount === undefined || amount.trim() === "")
    return "—"
  const match = DECIMAL.exec(amount.trim())
  if (!match) return amount
  const [, minus, whole, fraction = ""] = match
  const kobo = `${fraction}00`.slice(0, 2)
  const digits = whole.replace(/^0+(?=\d)/, "")
  return `${minus ?? ""}${groupDigits(digits)}.${kobo}`
}

/** `{amount: "1100040.00"}` → "₦1,100,040.00". A negative amount keeps its minus sign: "-₦0.01". */
export function formatNaira(money: Money | null | undefined): string {
  if (!money) return "—"
  const formatted = formatAmount(money.amount)
  if (formatted === "—") return formatted
  return formatted.startsWith("-") ? `-₦${formatted.slice(1)}` : `₦${formatted}`
}

/** "0.15" → "15%", "0.075" → "7.5%", "1" → "100%": the decimal point moved two places, as text. */
export function formatRate(rate: string | null | undefined): string {
  if (rate === null || rate === undefined || rate.trim() === "") return "—"
  const match = DECIMAL.exec(rate.trim())
  if (!match) return rate
  const [, minus, whole, fraction = ""] = match
  const padded = `${fraction}00`
  const intPart = `${whole}${padded.slice(0, 2)}`.replace(/^0+(?=\d)/, "")
  const rest = padded.slice(2).replace(/0+$/, "")
  return `${minus ?? ""}${intPart}${rest ? `.${rest}` : ""}%`
}

/** A balance in words: "₦600,000.00 owed", "₦20,000.00 in credit", "₦0.00". Never a minus sign. */
export function formatBalance(balance: Money, standing: Standing): string {
  if (standing === "CLEAR") return "₦0.00"
  const plain = formatNaira({
    ...balance,
    amount: balance.amount.replace(/^-/, ""),
  })
  return standing === "OWING" ? `${plain} owed` : `${plain} in credit`
}

/** The standing of a plain decimal string, for figures sent without one (a statement's closing balance). */
export function standingOf(amount: string): Standing {
  const match = DECIMAL.exec(amount.trim())
  if (!match || /^0*$/.test(`${match[2]}${match[3] ?? ""}`)) return "CLEAR"
  return match[1] ? "OWING" : "IN_CREDIT"
}

/** What an officer typed in a money field ("1,500,000.00") as the backend takes it ("1500000.00"). */
export function toAmount(typed: string): string {
  return typed.replaceAll(",", "").trim()
}

/** A money field's value: digits, an optional point and at most two decimals; commas allowed. */
export const MONEY_INPUT = /^\d{1,3}(,?\d{3})*(\.\d{1,2})?$|^\d+(\.\d{1,2})?$/
