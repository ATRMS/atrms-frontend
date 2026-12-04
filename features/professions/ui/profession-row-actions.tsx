"use client"

import {
  CircleCheckIcon,
  CircleOffIcon,
  PencilLineIcon,
  Trash2Icon,
} from "lucide-react"
import { useState } from "react"

import { DeleteRecordDialog } from "@/components/shared/delete-record-dialog"
import { apiPaths } from "@/lib/api/endpoints"
import { queryKeys } from "@/lib/query-keys"

import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import type { ProfessionListItem } from "@/features/professions/types"
import { ActivateProfessionAlert } from "@/features/professions/ui/activate-profession-alert"
import { DeactivateProfessionAlert } from "@/features/professions/ui/deactivate-profession-alert"
import { ProfessionUpsertDialog } from "@/features/professions/ui/profession-upsert-dialog"
import { DataTableRowActions } from "@/components/data-table/data-table-row-actions"

export function ProfessionRowActions({
  profession,
}: {
  profession: ProfessionListItem
}) {
  const [editOpen, setEditOpen] = useState(false)
  const [deactivateOpen, setDeactivateOpen] = useState(false)
  const [activateOpen, setActivateOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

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

  if (canWrite && profession.isActive) {
    lifecycleItems.push({
      id: "deactivate",
      label: "Deactivate",
      icon: CircleOffIcon,
      variant: "destructive" as const,
      onSelect: () => setDeactivateOpen(true),
    })
  }

  if (canWrite && !profession.isActive) {
    lifecycleItems.push({
      id: "activate",
      label: "Activate",
      icon: CircleCheckIcon,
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
        subjectLabel={profession.name}
        menuTitle={profession.code}
        groups={groups}
      />
      <DeleteRecordDialog
        record={deleting ? profession : null}
        singular="profession"
        path={apiPaths.masterData.professionDetail}
        invalidate={queryKeys.masterData.professionsRoot()}
        onClose={() => setDeleting(false)}
      />
      <ProfessionUpsertDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        profession={profession}
      />
      <DeactivateProfessionAlert
        professionId={profession.id}
        professionName={profession.name}
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
      />
      <ActivateProfessionAlert
        professionId={profession.id}
        professionName={profession.name}
        open={activateOpen}
        onOpenChange={setActivateOpen}
      />
    </>
  )
}
