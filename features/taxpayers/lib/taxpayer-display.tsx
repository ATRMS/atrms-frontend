import { format, isValid, parseISO } from "date-fns"
import {
  CircleCheckIcon,
  CirclePauseIcon,
  CircleSlashIcon,
  CircleXIcon,
  ClockIcon,
  Undo2Icon,
  type LucideIcon,
} from "lucide-react"

import type {
  RegistrationStatus,
  TaxpayerCategory,
  TaxpayerStatus,
} from "@/features/taxpayers/types"
import { Badge } from "@/components/ui/badge"

/** The detail page for a taxpayer of this category. */
export function taxpayerHref(row: {
  id: string
  category: TaxpayerCategory
}): string {
  const id = encodeURIComponent(row.id)
  switch (row.category) {
    case "INDIVIDUAL":
      return `/admin/taxpayers/individuals/${id}`
    case "CORPORATE":
      return `/admin/taxpayers/corporates/${id}`
    case "STATE_AGENCY":
      return `/admin/taxpayers/state-agencies/${id}`
  }
}

/** Opens a taxpayer by its Tax ID, through the lookup (TASK-F812). */
export function taxIdHref(taxId: string): string {
  return `/admin/taxpayers/tax-id/${encodeURIComponent(taxId)}`
}

/** Opens any taxpayer by its id, whatever its category (inbox rows, lookups). */
export function openTaxpayerHref(id: string): string {
  return `/admin/taxpayers/open/${encodeURIComponent(id)}`
}

const CATEGORY_LABEL: Record<TaxpayerCategory, string> = {
  INDIVIDUAL: "Individual",
  CORPORATE: "Corporate",
  STATE_AGENCY: "State Agency",
}

export function categoryLabel(category: TaxpayerCategory): string {
  return CATEGORY_LABEL[category] ?? category
}

export function TaxpayerCategoryBadge({
  category,
}: {
  category: TaxpayerCategory
}) {
  return (
    <Badge
      variant={category === "INDIVIDUAL" ? "outline" : "info"}
      className="font-normal"
    >
      {categoryLabel(category)}
    </Badge>
  )
}

// Every status is a word and an icon, never colour alone (the design system's Badge rule).
const STATUS_STYLE: Record<
  TaxpayerStatus,
  { variant: "success" | "outline" | "destructive"; icon: LucideIcon }
> = {
  ACTIVE: { variant: "success", icon: CircleCheckIcon },
  DORMANT: { variant: "outline", icon: CirclePauseIcon },
  DEREGISTERED: { variant: "destructive", icon: CircleXIcon },
}

const STATUS_LABEL: Record<TaxpayerStatus, string> = {
  ACTIVE: "Active",
  DORMANT: "Dormant",
  DEREGISTERED: "Deregistered",
}

export function taxpayerStatusLabel(status: TaxpayerStatus | null): string {
  return status ? (STATUS_LABEL[status] ?? status) : "Awaiting approval"
}

/** The status; before approval there is none, so it says so. */
export function TaxpayerStatusBadge({
  status,
}: {
  status: TaxpayerStatus | null
}) {
  if (!status)
    return (
      <Badge variant="pending">
        <ClockIcon data-icon="inline-start" />
        Awaiting approval
      </Badge>
    )
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.DORMANT
  return (
    <Badge variant={style.variant}>
      <style.icon data-icon="inline-start" />
      {taxpayerStatusLabel(status)}
    </Badge>
  )
}

const REGISTRATION_LABEL: Record<RegistrationStatus, string> = {
  PENDING: "Awaiting approval",
  RETURNED: "Returned",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
}

const REGISTRATION_STYLE: Record<
  RegistrationStatus,
  {
    variant: "success" | "pending" | "destructive" | "outline"
    icon: LucideIcon
  }
> = {
  PENDING: { variant: "pending", icon: ClockIcon },
  RETURNED: { variant: "pending", icon: Undo2Icon },
  APPROVED: { variant: "success", icon: CircleCheckIcon },
  REJECTED: { variant: "destructive", icon: CircleXIcon },
  CANCELLED: { variant: "outline", icon: CircleSlashIcon },
}

export function registrationStatusLabel(status: RegistrationStatus): string {
  return REGISTRATION_LABEL[status] ?? status
}

export function RegistrationStatusBadge({
  status,
}: {
  status: RegistrationStatus
}) {
  const style = REGISTRATION_STYLE[status] ?? REGISTRATION_STYLE.CANCELLED
  return (
    <Badge variant={style.variant}>
      <style.icon data-icon="inline-start" />
      {registrationStatusLabel(status)}
    </Badge>
  )
}

/** The Tax ID, or a note that it comes on approval. */
export function TaxIdText({ taxId }: { taxId: string | null }) {
  if (!taxId) {
    return (
      <span className="text-sm text-muted-foreground">Tax ID on approval</span>
    )
  }
  return (
    <Badge variant="outline" className="font-mono text-xs font-normal">
      {taxId}
    </Badge>
  )
}

export function formatTaxpayerDate(raw: string | null): string {
  if (!raw) return "—"
  const parsed = parseISO(raw)
  return isValid(parsed) ? format(parsed, "d MMM yyyy") : raw
}

export const TAXPAYER_STATUS_FILTER_OPTIONS = [
  { value: "__all__", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "DORMANT", label: "Dormant" },
  { value: "DEREGISTERED", label: "Deregistered" },
] as const
