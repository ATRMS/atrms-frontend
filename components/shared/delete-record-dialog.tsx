"use client"

import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query"
import { useState } from "react"

import { ApiErrorAlert } from "@/components/shared/api-error-alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { normaliseError } from "@/lib/api/client"
import { errorText } from "@/lib/api/describe-error"
import { deleteMasterDataRecord } from "@/lib/api/master-data"
import { notify } from "@/lib/notify"
import type { ApiError } from "@/types/api"

/** The refusal for an entry something still uses. */
export const IN_USE_KEY = "master-data.entry.in-use"

/**
 * Confirms and deletes one master data entry (demo feedback, 4 Dec 2026). Only an entry nothing
 * uses can be deleted; for one in use the server's reason ("… is in use, so it can't be deleted.
 * Deactivate it instead") stays in the dialog, so the person can close it and deactivate.
 */
export function DeleteRecordDialog({
  record,
  singular,
  path,
  invalidate,
  onClose,
}: {
  /** The entry to delete; null closes the dialog. */
  record: { id: string; name: string } | null
  /** What it is, in a sentence: "region", "tax office". */
  singular: string
  path: (id: string) => string
  /** The lists to refresh once it is gone. */
  invalidate: QueryKey
  onClose: () => void
}) {
  const client = useQueryClient()
  const [refusal, setRefusal] = useState<ApiError | null>(null)
  const remove = useMutation({
    mutationFn: (id: string) => deleteMasterDataRecord(path(id)),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: invalidate })
      notify.success(`${record?.name ?? "The entry"} deleted.`)
      close()
    },
    onError: (caught) => {
      const error = normaliseError(caught)
      if (error.status === 409 || error.status === 400) setRefusal(error)
      else notify.error(errorText(error))
    },
  })

  function close() {
    setRefusal(null)
    onClose()
  }

  return (
    <AlertDialog
      open={Boolean(record)}
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {refusal ? `Can't delete this ${singular}` : `Delete ${singular}?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {refusal
              ? "Deactivating it stops it being chosen for new records, and keeps the ones that use it."
              : `${record?.name ?? ""} will be removed from the lists. Its history stays in the audit logs. Only an entry nothing uses can be deleted.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {refusal ? (
          <ApiErrorAlert
            error={{ message: refusal.message, traceId: refusal.traceId }}
            title="Still in use"
          />
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>{refusal ? "Close" : "Cancel"}</AlertDialogCancel>
          {refusal || !record ? null : (
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault()
                remove.mutate(record.id)
              }}
            >
              {remove.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
