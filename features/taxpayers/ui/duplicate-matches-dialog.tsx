"use client"

import { ExternalLinkIcon } from "lucide-react"
import { useState } from "react"

import {
  blockingMatch,
  DUPLICATE_REASON_MIN,
  duplicateFieldTitle,
  duplicateMatches,
  duplicateReasonRefusal,
  type DuplicateMatch,
} from "@/features/taxpayers/lib/taxpayer-errors"
import { registrationStatusLabel } from "@/features/taxpayers/lib/taxpayer-display"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import type { ApiError } from "@/types/api"

/**
 * The duplicate dialog's state, shared by every form that saves a registration (TASK-F808).
 * `handleError` opens the dialog for a 409 `taxpayer.duplicate`, keeping `resend` to send the same
 * save again with the officer's reason, and puts a too-short reason under the reason field.
 */
export function useDuplicateDialog() {
  const [state, setState] = useState<{
    matches: DuplicateMatch[]
    resend: (reason: string) => void
  } | null>(null)
  const [reasonError, setReasonError] = useState<string | null>(null)

  function close() {
    setState(null)
    setReasonError(null)
  }

  /** True when the error was the dialog's to show; false leaves it to the form. */
  function handleError(
    err: ApiError,
    resend: (reason: string) => void
  ): boolean {
    // Only a save sent from the dialog carries a reason, so this refusal is always the dialog's.
    const tooShort = duplicateReasonRefusal(err)
    if (tooShort) {
      setReasonError(tooShort)
      return true
    }
    const matches = duplicateMatches(err)
    if (matches) {
      setState({ matches, resend })
      setReasonError(null)
      return true
    }
    close()
    return false
  }

  return {
    handleError,
    close,
    dialogProps: {
      open: state !== null,
      matches: state?.matches ?? [],
      reasonError,
      onAccept: (reason: string) => state?.resend(reason),
      onClose: close,
    },
  }
}

function MatchesTable({ matches }: { matches: DuplicateMatch[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Matches on</TableHead>
            <TableHead>Taxpayer</TableHead>
            <TableHead>Tax ID</TableHead>
            <TableHead>Registration</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {matches.map((m) => (
            <TableRow key={`${m.field}-${m.taxpayerId}`}>
              <TableCell>{duplicateFieldTitle(m.field)}</TableCell>
              <TableCell>
                <a
                  href={`/admin/taxpayers/open/${encodeURIComponent(m.taxpayerId)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
                >
                  {m.name}
                  <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </TableCell>
              <TableCell className="font-mono text-xs">
                {m.taxId ?? "Awaiting approval"}
              </TableCell>
              <TableCell>
                {registrationStatusLabel(m.registrationStatus)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/**
 * The matches a save was refused for. A NIN or CAC number match can only be closed; a phone or
 * email match can be accepted with a reason of at least ten characters.
 */
export function DuplicateMatchesDialog({
  open,
  onClose,
  ...body
}: {
  open: boolean
  matches: DuplicateMatch[]
  reasonError: string | null
  onAccept: (reason: string) => void
  onClose: () => void
  pending?: boolean
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? null : onClose())}>
      <DialogContent className="sm:max-w-2xl">
        {/* The body unmounts when the dialog closes, so each opening starts with an empty reason. */}
        <DuplicateDialogBody {...body} onClose={onClose} />
      </DialogContent>
    </Dialog>
  )
}

function DuplicateDialogBody({
  matches,
  reasonError,
  onAccept,
  onClose,
  pending,
}: {
  matches: DuplicateMatch[]
  reasonError: string | null
  onAccept: (reason: string) => void
  onClose: () => void
  pending?: boolean
}) {
  const [reason, setReason] = useState("")
  const [touched, setTouched] = useState(false)
  const blocking = blockingMatch(matches)
  const tooShort = reason.trim().length < DUPLICATE_REASON_MIN
  const shownError =
    reasonError ??
    (touched && tooShort
      ? `Give a reason of at least ${DUPLICATE_REASON_MIN} characters.`
      : null)

  return (
    <>
      <DialogHeader>
        <DialogTitle>This registration matches another</DialogTitle>
        <DialogDescription>
          Nothing was saved. Check the taxpayer it matches before you go on.
        </DialogDescription>
      </DialogHeader>

      <MatchesTable matches={matches} />

      {blocking ? (
        <Alert variant="destructive">
          <AlertTitle>
            This {blocking === "nin" ? "NIN" : "CAC number"} is already
            registered
          </AlertTitle>
          <AlertDescription>
            It can&apos;t be registered twice. Correct the number, or stop if
            this is the same taxpayer.
          </AlertDescription>
        </Alert>
      ) : (
        <Field data-invalid={Boolean(shownError)}>
          <FieldLabel htmlFor="duplicate-reason">
            Why register it anyway?
            <span aria-hidden="true">*</span>
          </FieldLabel>
          <Textarea
            id="duplicate-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={Boolean(shownError)}
            rows={3}
          />
          <FieldDescription>
            For example, &quot;Brothers who share one phone&quot;. The
            supervisor sees this reason before approving.
          </FieldDescription>
          {shownError ? <FieldError>{shownError}</FieldError> : null}
        </Field>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {blocking ? "Close" : "Cancel"}
        </Button>
        {blocking ? null : (
          <Button
            type="button"
            disabled={pending}
            onClick={() => {
              setTouched(true)
              if (!tooShort) onAccept(reason.trim())
            }}
          >
            {pending ? "Saving…" : "Register anyway"}
          </Button>
        )}
      </DialogFooter>
    </>
  )
}
