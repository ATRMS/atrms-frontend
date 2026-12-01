"use client"

import { useQuery } from "@tanstack/react-query"
import Link from "next/link"

import { fetchDuplicateOverrides } from "@/features/taxpayers/api/taxpayers-api"
import {
  formatTaxpayerDate,
  openTaxpayerHref,
} from "@/features/taxpayers/lib/taxpayer-display"
import { duplicateFieldTitle } from "@/features/taxpayers/lib/taxpayer-errors"
import { queryKeys } from "@/lib/query-keys"

/**
 * The phone or email matches an officer accepted with a reason when capturing or changing this
 * taxpayer, so the supervisor sees them before approving (TASK-F808). Nothing when there are none.
 */
export function AcceptedMatches({ taxpayerId }: { taxpayerId: string }) {
  const { data: overrides = [] } = useQuery({
    queryKey: queryKeys.taxpayers.duplicateOverrides(taxpayerId),
    queryFn: () => fetchDuplicateOverrides(taxpayerId),
  })
  if (overrides.length === 0) return null

  return (
    <section
      aria-labelledby="accepted-matches"
      className="flex flex-col gap-3 rounded-lg border p-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="accepted-matches" className="text-sm font-semibold">
          Accepted matches
        </h2>
        <p className="text-sm text-muted-foreground">
          These details match another taxpayer. The officer accepted the match
          and gave a reason.
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {overrides.map((o) => (
          <li key={o.id} className="flex flex-col gap-1 text-sm">
            <span>
              <span className="font-medium">
                {duplicateFieldTitle(o.field)}
              </span>{" "}
              matches{" "}
              <Link
                href={openTaxpayerHref(o.matchedTaxpayerId)}
                target="_blank"
                className="underline underline-offset-4"
              >
                {/* The Tax ID as it was when the match was accepted; none if it awaited approval then. */}
                {o.matchedTaxId ?? "another registration"}
              </Link>
              <span className="text-muted-foreground">
                {" "}
                · accepted {formatTaxpayerDate(o.acceptedAt)}
              </span>
            </span>
            <span className="text-muted-foreground">Reason: {o.reason}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
