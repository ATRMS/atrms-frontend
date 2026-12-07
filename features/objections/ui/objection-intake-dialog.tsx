"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import {
  FileTextIcon,
  InfoIcon,
  TriangleAlertIcon,
  UploadIcon,
  XIcon,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useRef, useState } from "react"

import { IsoDatePicker } from "@/components/shared/iso-date-picker"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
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
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { normaliseError } from "@/lib/api/client"
import { errorText } from "@/lib/api/describe-error"
import { newIdempotencyKey } from "@/lib/api/idempotency"
import { formatDay } from "@/lib/format-day"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"
import { sizeText, uploadFile } from "@/features/assessment/api/files"
import { OBJECTION_TYPE } from "@/features/assessment/lib/status-display"
import { takeInObjection } from "@/features/objections/api/objections-api"
import type { ObjectionType } from "@/features/objections/types"
import type { Attachment } from "@/features/tax-accounts/types"

const GROUNDS_MIN = 20

/** What intake still needs, or null when it's ready (TASK-F1009). */
export function missingForIntake(input: {
  grounds: string
  submittedOn: string | undefined
  files: number
  uploading: boolean
}): string | null {
  if (input.grounds.trim().length < GROUNDS_MIN)
    return `State the grounds in at least ${GROUNDS_MIN} characters.`
  if (!input.submittedOn) return "Choose the day it was lodged."
  if (input.uploading) return "Wait for the upload to finish."
  if (input.files === 0) return "Attach the letter and its evidence."
  return null
}

/**
 * Taking in a walk-in objection (TASK-F1009). The objection's id is made when the dialog opens, the
 * files are uploaded against it, and the same Idempotency-Key is kept until it closes.
 */
export function ObjectionIntakeDialog({
  open,
  onOpenChange,
  assessment,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  assessment: {
    id: string
    assessmentNumber: string
    taxpayerName: string
    objectionDeadline: string | null
  }
}) {
  const router = useRouter()
  const client = useQueryClient()
  const [id] = useState(() => crypto.randomUUID())
  const [key] = useState(() => newIdempotencyKey())
  const [type, setType] = useState<ObjectionType>("AMOUNT_OF_INCOME")
  const [submittedOn, setSubmittedOn] = useState<string | undefined>(
    format(new Date(), "yyyy-MM-dd")
  )
  const [grounds, setGrounds] = useState("")
  const [files, setFiles] = useState<Attachment[]>([])
  const input = useRef<HTMLInputElement>(null)

  const upload = useMutation({
    mutationFn: (file: File) =>
      uploadFile("OBJECTION", id, "OBJECTION_LETTER", file),
    onSuccess: (file) => setFiles((now) => [...now, file]),
    onError: (error) => notify.error(errorText(error)),
  })
  const intake = useMutation({
    mutationFn: () =>
      takeInObjection(
        {
          id,
          assessmentId: assessment.id,
          type,
          grounds: grounds.trim(),
          submittedOn: submittedOn!,
          attachmentIds: files.map((f) => f.id),
        },
        key
      ),
    onSuccess: (o) => {
      notify.success(
        `Objection ${o.objectionNumber} taken in. A Review Officer picks it up.`
      )
      void client.invalidateQueries({ queryKey: queryKeys.objections.all })
      onOpenChange(false)
      router.push(`/assessment/objections/${encodeURIComponent(o.id)}`)
    },
  })
  const missing = missingForIntake({
    grounds,
    submittedOn,
    files: files.length,
    uploading: upload.isPending,
  })
  const api = intake.error ? normaliseError(intake.error) : null
  const openOne =
    api?.messageKey === "objection.objection.duplicate" &&
    typeof api.details?.objectionId === "string"
      ? api.details.objectionId
      : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Take in an objection</DialogTitle>
          <DialogDescription>
            To assessment {assessment.assessmentNumber} (
            {assessment.taxpayerName}).
            {assessment.objectionDeadline
              ? ` Open until ${formatDay(assessment.objectionDeadline)}.`
              : ""}{" "}
            The amount stays due while it is reviewed.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="objection-type">Type</FieldLabel>
              <Select
                value={type}
                onValueChange={(v) => setType(v as ObjectionType)}
              >
                <SelectTrigger id="objection-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {Object.entries(OBJECTION_TYPE).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="objection-lodged">Lodged on</FieldLabel>
              <IsoDatePicker
                id="objection-lodged"
                value={submittedOn}
                onChange={setSubmittedOn}
                invalid={false}
                disableFuture
                placeholder="Choose the day"
              />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="objection-grounds">Grounds</FieldLabel>
            <Textarea
              id="objection-grounds"
              rows={4}
              maxLength={4000}
              value={grounds}
              onChange={(e) => setGrounds(e.target.value)}
            />
            <FieldDescription>
              Why the taxpayer objects, in at least {GROUNDS_MIN} characters.
            </FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="objection-files">
              Letter and evidence
            </FieldLabel>
            <input
              ref={input}
              id="objection-files"
              type="file"
              accept="application/pdf,image/*"
              className="sr-only"
              onChange={(e) => {
                const chosen = e.target.files?.[0]
                if (chosen) upload.mutate(chosen)
                e.target.value = ""
              }}
            />
            <ul className="flex flex-col gap-2">
              {files.map((f) => (
                <li
                  key={f.id}
                  className="flex items-center gap-3 rounded-lg border px-3 py-2"
                >
                  <FileTextIcon
                    aria-hidden
                    className="size-5 shrink-0 text-primary"
                  />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {f.fileName}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {sizeText(f.sizeBytes)}
                  </span>
                  {f.scanStatus === "PENDING" ? (
                    <Badge variant="secondary">Being checked</Badge>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${f.fileName}`}
                    onClick={() =>
                      setFiles((now) => now.filter((x) => x.id !== f.id))
                    }
                  >
                    <XIcon />
                  </Button>
                </li>
              ))}
            </ul>
            <Button
              type="button"
              variant="outline"
              className="self-start"
              disabled={upload.isPending}
              onClick={() => input.current?.click()}
            >
              {upload.isPending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <UploadIcon data-icon="inline-start" />
              )}
              Attach a file
            </Button>
          </Field>
        </FieldGroup>
        <Alert>
          <InfoIcon aria-hidden />
          <AlertDescription>
            A Review Officer picks it up from the office&apos;s inbox. You
            can&apos;t review or decide it yourself.
          </AlertDescription>
        </Alert>
        {intake.isError ? (
          <Alert variant="destructive">
            <TriangleAlertIcon aria-hidden />
            <AlertDescription>
              {errorText(intake.error)}
              {openOne ? (
                <>
                  {" "}
                  <Link
                    href={`/assessment/objections/${encodeURIComponent(openOne)}`}
                    className="font-medium underline underline-offset-4"
                  >
                    Open it
                  </Link>
                </>
              ) : null}
            </AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          {missing ? (
            <span className="mr-auto self-center text-sm text-muted-foreground">
              {missing}
            </span>
          ) : null}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={Boolean(missing) || intake.isPending}
            onClick={() => intake.mutate()}
          >
            {intake.isPending ? <Spinner data-icon="inline-start" /> : null}
            Take it in
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
