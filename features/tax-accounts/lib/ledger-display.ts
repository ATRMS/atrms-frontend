import { formatAmount, type Money } from "@/lib/money"
import type { LedgerEntry } from "@/features/tax-accounts/types"

/**
 * A ledger balance in words, short for a table cell: "300.00 owed", "20.00 in credit", "0.00".
 * Ledger balances are credits less debits, so a negative one is owed.
 */
export function shortBalance(money: Money): string {
  const amount = money.amount.trim()
  if (/^-?0*(\.0+)?$/.test(amount)) return "0.00"
  return amount.startsWith("-")
    ? `${formatAmount(amount.slice(1))} owed`
    : `${formatAmount(amount)} in credit`
}

/** What a line says about the lines it is linked to, when they are on the page. */
export function ledgerLinks(
  entry: LedgerEntry,
  onPage: Map<string, LedgerEntry>
) {
  const applies = entry.appliesToEntryId
    ? onPage.get(entry.appliesToEntryId)
    : undefined
  const reverses = entry.reversesEntryId
    ? onPage.get(entry.reversesEntryId)
    : undefined
  return {
    pays: entry.appliesToEntryId
      ? applies?.reference
        ? `Pays ${applies.reference}`
        : "Applied to an earlier liability"
      : null,
    undoes: entry.reversesEntryId
      ? {
          text: reverses?.reference
            ? `Undoes ${reverses.reference}`
            : "Undoes an earlier line",
          anchor: reverses ? `#entry-${reverses.id}` : null,
        }
      : null,
    reversedBy: entry.reversedByEntryId
      ? {
          anchor: onPage.has(entry.reversedByEntryId)
            ? `#entry-${entry.reversedByEntryId}`
            : null,
        }
      : null,
  }
}
