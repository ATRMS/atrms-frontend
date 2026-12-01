import { format, isValid, parseISO } from "date-fns"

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
      variant={category === "INDIVIDUAL" ? "outline" : "secondary"}
      className="font-normal"
    >
      {categoryLabel(category)}
    </Badge>
  )
}

const STATUS_VARIANT: Record<
  TaxpayerStatus,
  "success" | "secondary" | "destructive"
> = {
  ACTIVE: "success",
  DORMANT: "secondary",
  DEREGISTERED: "destructive",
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
  if (!status) return <Badge variant="pending">Awaiting approval</Badge>
  return (
    <Badge variant={STATUS_VARIANT[status] ?? "secondary"}>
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

export function registrationStatusLabel(status: RegistrationStatus): string {
  return REGISTRATION_LABEL[status] ?? status
}

export function RegistrationStatusBadge({
  status,
}: {
  status: RegistrationStatus
}) {
  const variant =
    status === "APPROVED"
      ? "success"
      : status === "PENDING"
        ? "pending"
        : status === "RETURNED"
          ? "secondary"
          : "outline"
  return <Badge variant={variant}>{registrationStatusLabel(status)}</Badge>
}

/** The Tax ID, or a note that it comes on approval. */
export function TaxIdText({ taxId }: { taxId: string | null }) {
  if (!taxId) {
    return (
      <span className="text-sm text-muted-foreground">Awaiting approval</span>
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
  return isValid(parsed) ? format(parsed, "MMM d, yyyy") : raw
}

export const TAXPAYER_STATUS_FILTER_OPTIONS = [
  { value: "__all__", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "DORMANT", label: "Dormant" },
  { value: "DEREGISTERED", label: "Deregistered" },
] as const
