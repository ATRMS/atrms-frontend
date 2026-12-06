"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { FileTextIcon, UploadIcon } from "lucide-react"
import { useRef, useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"

import {
  FormErrorAlert,
  useFormServerError,
} from "@/components/shared/form-error"
import { FormField } from "@/components/shared/form-field"
import { IsoDatePicker } from "@/components/shared/iso-date-picker"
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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { errorText } from "@/lib/api/describe-error"
import { notify } from "@/lib/notify"
import { lookupsQueryOptions } from "@/lib/query/lookups"
import { queryKeys } from "@/lib/query-keys"
import {
  actOnOpeningBalance,
  saveOpeningBalance,
  uploadEvidence,
} from "@/features/tax-accounts/api/tax-accounts-api"
import {
  OPENING_BALANCE_FIELD_KEYS,
  openingBalanceDefaults,
  openingBalanceSchema,
  toOpeningBalanceRequest,
  type OpeningBalanceForm,
} from "@/features/tax-accounts/schemas"
import type { Attachment, OpeningBalance } from "@/features/tax-accounts/types"

function sizeText(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/**
 * Mounted fresh each time it opens (the caller renders it only while open), so the form starts
 * from the record or empty without an effect.
 *
 * Add or change an opening balance (TASK-F909): arrears from the old system, with its statement as
 * evidence. Save draft keeps it; Submit for approval saves it and sends it to another officer.
 */
export function OpeningBalanceDialog({
  accountId,
  taxpayerLabel,
  existing,
  open,
  onOpenChange,
}: {
  accountId: string
  taxpayerLabel: string
  existing: OpeningBalance | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const client = useQueryClient()
  const taxTypes = useQuery(lookupsQueryOptions(["taxTypes"]))
  const form = useForm<OpeningBalanceForm>({
    resolver: zodResolver(openingBalanceSchema),
    defaultValues: openingBalanceDefaults(existing),
  })
  const serverError = useFormServerError(form, OPENING_BALANCE_FIELD_KEYS)
  const [file, setFile] = useState<Attachment | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  // Set once a save succeeds, so a submit refused after it changes that record, not a new one.
  const savedId = useRef<string | null>(null)
  const evidenceId = useWatch({
    control: form.control,
    name: "evidenceAttachmentId",
  })

  const upload = useMutation({
    mutationFn: (chosen: File) => uploadEvidence(accountId, chosen),
    onSuccess: (attachment) => {
      setFile(attachment)
      form.setValue("evidenceAttachmentId", attachment.id, {
        shouldDirty: true,
      })
      form.clearErrors("evidenceAttachmentId")
    },
    onError: (error) =>
      form.setError("evidenceAttachmentId", {
        type: "server",
        message: errorText(error),
      }),
  })

  const save = useMutation({
    mutationFn: async ({
      values,
      submit,
    }: {
      values: OpeningBalanceForm
      submit: boolean
    }) => {
      const saved = await saveOpeningBalance(
        accountId,
        savedId.current ?? existing?.id ?? null,
        toOpeningBalanceRequest(values)
      )
      savedId.current = saved.id
      void client.invalidateQueries({
        queryKey: queryKeys.taxAccounts.openingBalances(accountId),
      })
      return submit ? actOnOpeningBalance(accountId, saved.id, "submit") : saved
    },
    onMutate: () => serverError.clear(),
    onSuccess: (saved) => {
      notify.success(
        saved.status === "SUBMITTED"
          ? "Opening balance submitted. Another officer approves it from Approvals."
          : "Opening balance saved as a draft."
      )
      void client.invalidateQueries({
        queryKey: queryKeys.taxAccounts.openingBalances(accountId),
      })
      onOpenChange(false)
    },
    onError: serverError.onError,
  })

  const busy = save.isPending || upload.isPending
  const submit = (asSubmit: boolean) =>
    form.handleSubmit((values) => {
      if (asSubmit && !values.evidenceAttachmentId) {
        form.setError("evidenceAttachmentId", {
          type: "manual",
          message:
            "Attach the old system's statement or ledger extract as evidence before submitting",
        })
        return
      }
      save.mutate({ values, submit: asSubmit })
    })()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {existing ? "Change the opening balance" : "Add an opening balance"}
          </DialogTitle>
          <DialogDescription>
            Arrears from the old system for {taxpayerLabel}. Another officer
            approves it before it reaches the ledger.
          </DialogDescription>
        </DialogHeader>
        <FormErrorAlert error={serverError.error} />
        <form noValidate onSubmit={(e) => e.preventDefault()}>
          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
              <FormField
                control={form.control}
                name="taxTypeId"
                label="Tax type"
                required
                render={({ field, fieldState }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      id={field.name}
                      className="w-full"
                      aria-invalid={fieldState.invalid}
                    >
                      <SelectValue placeholder="Choose the tax type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {(taxTypes.data?.taxTypes ?? []).map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name} ({t.code})
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                )}
              />
              <FormField
                control={form.control}
                name="taxYear"
                label="Tax year"
                required
                render={({ field, fieldState }) => (
                  <Input
                    {...field}
                    id={field.name}
                    inputMode="numeric"
                    aria-invalid={fieldState.invalid}
                  />
                )}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="amount"
                label="Amount"
                required
                render={({ field, fieldState }) => (
                  <InputGroup>
                    <InputGroupAddon>
                      <InputGroupText>₦</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput
                      {...field}
                      id={field.name}
                      inputMode="decimal"
                      className="text-right tabular-nums"
                      aria-invalid={fieldState.invalid}
                    />
                  </InputGroup>
                )}
              />
              <FormField
                control={form.control}
                name="effectiveDate"
                label="Effective date"
                required
                description="The old system's due date."
                render={({ field, fieldState }) => (
                  <IsoDatePicker
                    id={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    invalid={fieldState.invalid}
                    placeholder="Choose a day"
                    disableFuture
                  />
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="legacyReference"
              label="Old system reference"
              required
              description="Up to 40 characters."
              render={({ field, fieldState }) => (
                <Input
                  {...field}
                  id={field.name}
                  maxLength={40}
                  aria-invalid={fieldState.invalid}
                />
              )}
            />
            <Controller
              control={form.control}
              name="evidenceAttachmentId"
              render={({ fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="evidence-file">Evidence</FieldLabel>
                  <input
                    ref={fileInput}
                    id="evidence-file"
                    type="file"
                    accept="application/pdf,image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const chosen = e.target.files?.[0]
                      if (chosen) upload.mutate(chosen)
                      e.target.value = ""
                    }}
                  />
                  {evidenceId ? (
                    <div className="flex items-center gap-3 rounded-lg border px-3 py-2">
                      <FileTextIcon
                        aria-hidden
                        className="size-5 shrink-0 text-primary"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {file?.fileName ?? "The attached statement"}
                        </p>
                        {file ? (
                          <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            {sizeText(file.sizeBytes)}
                            {file.scanStatus === "PENDING" ? (
                              <Badge variant="secondary">
                                Being checked for viruses
                              </Badge>
                            ) : null}
                          </p>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => fileInput.current?.click()}
                      >
                        Replace
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      className="self-start"
                      disabled={upload.isPending}
                      onClick={() => fileInput.current?.click()}
                    >
                      {upload.isPending ? (
                        <Spinner data-icon="inline-start" />
                      ) : (
                        <UploadIcon data-icon="inline-start" />
                      )}
                      {upload.isPending ? "Uploading…" : "Attach the statement"}
                    </Button>
                  )}
                  <FieldDescription>
                    The old system&apos;s statement or ledger extract, as a PDF
                    or a picture. Needed to submit; a draft can be saved without
                    it.
                  </FieldDescription>
                  <FieldError
                    errors={fieldState.error ? [fieldState.error] : undefined}
                  />
                </Field>
              )}
            />
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => submit(false)}
          >
            Save draft
          </Button>
          <Button type="button" disabled={busy} onClick={() => submit(true)}>
            {save.isPending ? <Spinner data-icon="inline-start" /> : null}
            {existing?.status === "RETURNED"
              ? "Submit again"
              : "Submit for approval"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
