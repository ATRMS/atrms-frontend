"use client"

import { useQuery } from "@tanstack/react-query"
import { format, isValid, parseISO } from "date-fns"
import { CheckIcon } from "lucide-react"
import type { ReactNode } from "react"

import {
  fetchTaxAccount,
  fetchTaxpayerSummary,
} from "@/features/taxpayers/api/taxpayers-api"
import {
  RegistrationStatusBadge,
  TaxIdText,
  TaxpayerStatusBadge,
} from "@/features/taxpayers/lib/taxpayer-display"
import type {
  RegistrationStatus,
  TaxpayerStatus,
} from "@/features/taxpayers/types"
import { StatusActions } from "@/features/taxpayers/ui/status-actions"
import { Badge } from "@/components/ui/badge"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { queryKeys } from "@/lib/query-keys"

function when(raw: string | null): string | null {
  if (!raw) return null
  const d = parseISO(raw)
  return isValid(d) ? format(d, "MMM d, yyyy") : raw
}

function taxAccountStatusLabel(status: string): string {
  return status === "OPEN" ? "open" : status.toLowerCase()
}

/**
 * The top of every taxpayer detail page: name, Tax ID, status and its reason, the stored
 * registry check, the Tax Account, and the status actions of an approved taxpayer (TASK-F810).
 */
export function TaxpayerHeader({
  taxpayerId,
  name,
  taxId,
  status,
  registrationStatus,
  registeredAt,
  actions,
}: {
  taxpayerId: string
  name: string
  taxId: string | null
  status: TaxpayerStatus | null
  registrationStatus: RegistrationStatus
  registeredAt: string | null
  actions?: ReactNode
}) {
  // The summary adds the status reason and the stored NIN or CAC check.
  const { data: summary } = useQuery({
    queryKey: queryKeys.taxpayers.summary(taxpayerId),
    queryFn: () => fetchTaxpayerSummary(taxpayerId),
  })
  // Only an approved taxpayer has a Tax Account; before that it is 404.
  const { data: taxAccount } = useQuery({
    queryKey: queryKeys.taxpayers.taxAccount(taxpayerId),
    queryFn: () => fetchTaxAccount(taxpayerId),
    enabled: registrationStatus === "APPROVED",
  })
  const registered = when(registeredAt)

  return (
    <header className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
          <TaxIdText taxId={taxId} />
          {registrationStatus === "APPROVED" ? (
            <TaxpayerStatusBadge status={status} />
          ) : (
            <RegistrationStatusBadge status={registrationStatus} />
          )}
          {summary?.verification ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge variant="success" tabIndex={0}>
                  <CheckIcon data-icon="inline-start" aria-hidden="true" />
                  {summary.verification.kind} verified
                </Badge>
              </TooltipTrigger>
              <TooltipContent>
                Checked with the registry on{" "}
                {when(summary.verification.checkedAt)}
                {summary.verification.provider === "stub"
                  ? " (simulated; QoreID not connected)"
                  : ""}
              </TooltipContent>
            </Tooltip>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">
          {registered
            ? `Registered ${registered}`
            : "The Tax ID is issued when the registration is approved."}
          {summary?.statusReason ? ` · ${summary.statusReason}` : ""}
        </p>
        {taxAccount ? (
          <p className="text-sm text-muted-foreground">
            Tax Account: {taxAccountStatusLabel(taxAccount.status)} since{" "}
            {when(taxAccount.openedAt)}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {actions}
        {registrationStatus === "APPROVED" ? (
          <StatusActions taxpayerId={taxpayerId} name={name} status={status} />
        ) : null}
      </div>
    </header>
  )
}
