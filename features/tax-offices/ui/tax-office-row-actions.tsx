"use client"

import { useQuery } from "@tanstack/react-query"
import {
  CircleCheckIcon,
  CircleOffIcon,
  PencilLineIcon,
  Trash2Icon,
} from "lucide-react"
import { useState } from "react"

import { DeleteRecordDialog } from "@/components/shared/delete-record-dialog"
import { apiPaths } from "@/lib/api/endpoints"
import { lookupsQueryOptions } from "@/lib/query/lookups"
import { queryKeys } from "@/lib/query-keys"

import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import type { TaxOfficeListItem } from "@/features/tax-offices/types"
import { ActivateTaxOfficeAlert } from "@/features/tax-offices/ui/activate-tax-office-alert"
import { DeactivateTaxOfficeAlert } from "@/features/tax-offices/ui/deactivate-tax-office-alert"
import { TaxOfficeFormSheet } from "@/features/tax-offices/ui/tax-office-form-sheet"
import { DataTableRowActions } from "@/components/data-table/data-table-row-actions"

export function TaxOfficeRowActions({
  taxOffice,
}: {
  taxOffice: TaxOfficeListItem
}) {
  const [editOpen, setEditOpen] = useState(false)
  const [deactivateOpen, setDeactivateOpen] = useState(false)
  const [activateOpen, setActivateOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  // The lookups list active regions only, so an office whose region is missing there can't be activated.
  const { data: lookups, isPending: regionsPending } = useQuery(
    lookupsQueryOptions(["regions"])
  )
  const regionActive =
    regionsPending ||
    (lookups?.regions ?? []).some((r) => r.id === taxOffice.regionId)

  const canWrite = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.masterDataWrite)
  )

  const primaryItems = []

  if (canWrite) {
    primaryItems.push({
      id: "edit",
      label: "Edit",
      icon: PencilLineIcon,
      onSelect: () => setEditOpen(true),
    })
  }

  const lifecycleItems = []

  if (canWrite && taxOffice.isActive) {
    lifecycleItems.push({
      id: "deactivate",
      label: "Deactivate",
      icon: CircleOffIcon,
      variant: "destructive" as const,
      onSelect: () => setDeactivateOpen(true),
    })
  }

  if (canWrite && !taxOffice.isActive) {
    lifecycleItems.push({
      id: "activate",
      label: "Activate",
      icon: CircleCheckIcon,
      disabled: !regionActive,
      hint: regionActive
        ? undefined
        : "Its region is inactive. Activate the region first.",
      onSelect: () => setActivateOpen(true),
    })
  }

  if (canWrite) {
    lifecycleItems.push({
      id: "delete",
      label: "Delete",
      icon: Trash2Icon,
      variant: "destructive" as const,
      onSelect: () => setDeleting(true),
    })
  }

  const groups = []

  if (primaryItems.length > 0) {
    groups.push({ id: "primary", items: primaryItems })
  }

  if (lifecycleItems.length > 0) {
    groups.push({ id: "lifecycle", items: lifecycleItems })
  }

  if (groups.length === 0) {
    return <span className="text-muted-foreground">—</span>
  }

  return (
    <>
      <DataTableRowActions
        subjectLabel={taxOffice.name}
        menuTitle={taxOffice.code}
        groups={groups}
      />
      <TaxOfficeFormSheet
        open={editOpen}
        onOpenChange={setEditOpen}
        taxOffice={taxOffice}
      />
      <DeactivateTaxOfficeAlert
        taxOfficeId={taxOffice.id}
        taxOfficeName={taxOffice.name}
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
      />
      <DeleteRecordDialog
        record={deleting ? taxOffice : null}
        singular="tax office"
        path={apiPaths.masterData.taxOfficeDetail}
        invalidate={queryKeys.masterData.taxOfficesRoot()}
        onClose={() => setDeleting(false)}
      />
      <ActivateTaxOfficeAlert
        taxOfficeId={taxOffice.id}
        taxOfficeName={taxOffice.name}
        open={activateOpen}
        onOpenChange={setActivateOpen}
      />
    </>
  )
}
