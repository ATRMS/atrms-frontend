"use client"

import { useQuery } from "@tanstack/react-query"
import { useState } from "react"

import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import {
  latestReturnRemarks,
  registrationActionError,
  registrationActionSuccess,
  registrationBarMode,
} from "@/features/taxpayers/lib/registration-bar"
import { duplicateMatches } from "@/features/taxpayers/lib/taxpayer-errors"
import type { RegistrationStatus } from "@/features/taxpayers/types"
import {
  DuplicateMatchesDialog,
  useDuplicateDialog,
} from "@/features/taxpayers/ui/duplicate-matches-dialog"
import { useRegistrationActionMutation } from "@/features/taxpayers/usecases/taxpayer-actions.usecase"
import { fetchWorkflowInstance } from "@/features/workflow/api/workflow-api"
import { RemarksDialog } from "@/features/workflow/ui/remarks-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import type { RegistrationAction } from "@/lib/api/endpoints"
import { normaliseError } from "@/lib/api/client"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"

/**
 * The approval of a registration (TASK-F807): a supervisor approves, returns or rejects it; the
 * officer who captured a returned one fixes it (`onEdit`), submits it again or cancels it. A
 * resubmission refused for a phone or email match opens the duplicate dialog (TASK-F808):
 * `acceptMatches` saves the officer's reason, then it is submitted again.
 */
export function RegistrationActionBar({
  taxpayerId,
  registrationStatus,
  instanceId,
  onEdit,
  acceptMatches,
}: {
  taxpayerId: string
  registrationStatus: RegistrationStatus
  instanceId: string | null
  onEdit: () => void
  acceptMatches?: (reason: string) => Promise<unknown>
}) {
  const meId = useAuthStore((s) => s.user?.id ?? null)
  const canApprove = useAuthStore((s) =>
    s.hasPermission(PermissionCodes.taxpayerApproveRegistration)
  )
  const open =
    registrationStatus === "PENDING" || registrationStatus === "RETURNED"
  const { data: instance } = useQuery({
    queryKey: queryKeys.workflow.instance(instanceId ?? ""),
    queryFn: () => fetchWorkflowInstance(instanceId ?? ""),
    enabled: open && Boolean(instanceId),
    // A supervisor of another office can't see the history (404): no buttons, no retries.
    retry: (count, error) => normaliseError(error).status !== 404 && count < 3,
  })
  const mutation = useRegistrationActionMutation(taxpayerId)
  const [remarksFor, setRemarksFor] = useState<"return" | "reject" | null>(null)
  const [barHidden, setBarHidden] = useState(false)
  const duplicates = useDuplicateDialog()
  const [accepting, setAccepting] = useState(false)

  if (!open || !instance) return null
  const history = instance.history
  const mode = registrationBarMode({
    registrationStatus,
    meId,
    history,
    canApprove,
  })

  function act(action: RegistrationAction, remarks?: string) {
    mutation.mutate(
      { action, remarks },
      {
        onSuccess: (summary) => {
          setRemarksFor(null)
          duplicates.close()
          notify.success(registrationActionSuccess(action, summary.taxId))
        },
        onError: (error) => {
          const err = normaliseError(error)
          if (
            action === "submit" &&
            acceptMatches &&
            duplicateMatches(err) &&
            duplicates.handleError(err, submitWithReason)
          ) {
            return
          }
          duplicates.close()
          const shown = registrationActionError(err, action)
          setRemarksFor(null)
          // A toast, not an alert: the refetch that follows may remove the bar.
          notify.error(shown.message)
          if (shown.hideBar) setBarHidden(true)
        },
      }
    )
  }

  /** Saves the reason for the accepted matches as an edit, then submits again. */
  function submitWithReason(reason: string) {
    if (!acceptMatches) return
    setAccepting(true)
    acceptMatches(reason)
      .then(
        () => act("submit"),
        (error: unknown) => {
          const err = normaliseError(error)
          if (!duplicates.handleError(err, submitWithReason)) {
            notify.error(err.message)
          }
        }
      )
      .finally(() => setAccepting(false))
  }

  const returnRemarks =
    registrationStatus === "RETURNED" ? latestReturnRemarks(history) : null

  return (
    <div className="flex flex-col gap-3">
      {returnRemarks ? (
        <Alert>
          <AlertTitle>Returned for changes</AlertTitle>
          <AlertDescription>{returnRemarks}</AlertDescription>
        </Alert>
      ) : null}

      {mode === "review" && !barHidden ? (
        <div className="flex flex-wrap gap-2 rounded-lg border bg-muted/30 p-3">
          <Button
            type="button"
            disabled={mutation.isPending}
            onClick={() => act("finalize")}
          >
            Approve
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => setRemarksFor("return")}
          >
            Return…
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={mutation.isPending}
            onClick={() => setRemarksFor("reject")}
          >
            Reject…
          </Button>
        </div>
      ) : null}

      {mode === "resubmit" && !barHidden ? (
        <div className="flex flex-wrap gap-2 rounded-lg border bg-muted/30 p-3">
          <Button type="button" variant="outline" onClick={onEdit}>
            Edit
          </Button>
          <Button
            type="button"
            disabled={mutation.isPending}
            onClick={() => act("submit")}
          >
            Submit again
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={mutation.isPending}
            onClick={() => act("cancel")}
          >
            Cancel registration
          </Button>
        </div>
      ) : null}

      {mode === "maker-waiting" ? (
        <p className="text-sm text-muted-foreground">
          You captured this registration. A Registration Supervisor must approve
          it.
        </p>
      ) : null}

      {mode === "already-acted" ? (
        <p className="text-sm text-muted-foreground">
          You have already acted on this registration. Another approver takes
          the next step.
        </p>
      ) : null}

      {remarksFor ? (
        <RemarksDialog
          action={remarksFor}
          open
          onOpenChange={(next) => {
            if (!next) setRemarksFor(null)
          }}
          pending={mutation.isPending}
          onConfirm={(remarks) => act(remarksFor, remarks)}
        />
      ) : null}
      <DuplicateMatchesDialog
        {...duplicates.dialogProps}
        pending={mutation.isPending || accepting}
      />
    </div>
  )
}
