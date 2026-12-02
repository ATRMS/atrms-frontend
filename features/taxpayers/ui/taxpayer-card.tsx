import { TaxOfficeNameCell } from "@/components/shared/tax-office-name-cell"
import {
  categoryLabel,
  RegistrationStatusBadge,
  TaxIdText,
  TaxpayerStatusBadge,
} from "@/features/taxpayers/lib/taxpayer-display"
import type {
  RegistrationStatus,
  TaxpayerCategory,
  TaxpayerStatus,
} from "@/features/taxpayers/types"

/** A taxpayer as a card on a phone: name and status, the Tax ID, then category and office. */
export function TaxpayerCard({
  name,
  taxId,
  category,
  taxOfficeId,
  status,
  registrationStatus,
}: {
  name: string
  taxId: string | null
  category: TaxpayerCategory
  taxOfficeId: string
  status: TaxpayerStatus | null
  /** Shown instead of the status on the Registrations list. */
  registrationStatus?: RegistrationStatus
}) {
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="font-medium">{name}</span>
        {registrationStatus ? (
          <RegistrationStatusBadge status={registrationStatus} />
        ) : (
          <TaxpayerStatusBadge status={status} />
        )}
      </div>
      <TaxIdText taxId={taxId} />
      <span className="text-muted-foreground">
        {categoryLabel(category)} ·{" "}
        <TaxOfficeNameCell taxOfficeId={taxOfficeId} />
      </span>
    </>
  )
}
