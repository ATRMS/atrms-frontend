"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"

import { applyIndividualFormError } from "@/features/individual-taxpayers/lib/form-errors"
import { toRegisterIndividualPayload } from "@/features/individual-taxpayers/lib/register-payload"
import {
  emptyIndividualForm,
  individualFormSchema,
  type IndividualFormInput,
  type IndividualFormValues,
} from "@/features/individual-taxpayers/schemas"
import { IndividualFormFields } from "@/features/individual-taxpayers/ui/individual-form-fields"
import { useRegisterIndividualTaxpayerMutation } from "@/features/individual-taxpayers/usecases/register-individual-taxpayer.usecase"
import { taxpayerHref } from "@/features/taxpayers/lib/taxpayer-display"
import { registryUnavailable } from "@/features/taxpayers/lib/taxpayer-errors"
import {
  DuplicateMatchesDialog,
  useDuplicateDialog,
} from "@/features/taxpayers/ui/duplicate-matches-dialog"
import { RegistryUnavailableAlert } from "@/features/taxpayers/ui/registry-check"
import type { RegisterIndividualPayload } from "@/features/individual-taxpayers/types"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { normaliseError } from "@/lib/api/client"

export type RegisterIndividualSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Captures an individual's registration; the Tax ID comes when a supervisor approves it. */
export function RegisterIndividualSheet({
  open,
  onOpenChange,
}: RegisterIndividualSheetProps) {
  const router = useRouter()
  const registerMutation = useRegisterIndividualTaxpayerMutation()
  const [formError, setFormError] = useState<string | null>(null)
  const [registryDown, setRegistryDown] = useState(false)
  const duplicates = useDuplicateDialog()

  const form = useForm<IndividualFormInput, unknown, IndividualFormValues>({
    resolver: zodResolver(individualFormSchema),
    defaultValues: emptyIndividualForm,
  })

  useEffect(() => {
    if (open) {
      form.reset(emptyIndividualForm)
    }
  }, [open, form])

  function handleOpenChange(next: boolean) {
    if (!next) {
      setFormError(null)
      setRegistryDown(false)
      duplicates.close()
    }
    onOpenChange(next)
  }

  /** Sends the registration; a duplicate opens the dialog, which can send it again with a reason. */
  function send(payload: RegisterIndividualPayload) {
    setFormError(null)
    setRegistryDown(false)
    registerMutation.mutate(payload, {
      onSuccess: (created) => {
        handleOpenChange(false)
        router.push(taxpayerHref(created))
      },
      onError: (error) => {
        const err = normaliseError(error)
        const resend = (reason: string) =>
          send({ ...payload, duplicateOverride: { reason } })
        if (duplicates.handleError(err, resend)) return
        setRegistryDown(registryUnavailable(err))
        setFormError(applyIndividualFormError(err, form.setError))
      },
    })
  }

  function onSubmit(values: IndividualFormValues) {
    send(toRegisterIndividualPayload(values))
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="right"
        showCloseButton
        className="flex w-full flex-col gap-0 overflow-hidden p-0 data-[side=right]:sm:max-w-xl data-[side=right]:md:max-w-2xl"
      >
        <SheetHeader className="border-b">
          <SheetTitle>Register individual taxpayer</SheetTitle>
          <SheetDescription>
            The registration waits for a Registration Supervisor&apos;s
            approval. The Tax ID is issued when it is approved.
          </SheetDescription>
        </SheetHeader>

        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 py-4">
            {formError ? (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}
            {registryDown ? (
              <RegistryUnavailableAlert pending={registerMutation.isPending} />
            ) : null}
            <IndividualFormFields
              control={form.control}
              idPrefix="register-individual"
            />
          </div>

          <SheetFooter className="shrink-0 gap-2 border-t bg-muted/30 sm:flex-row sm:justify-end">
            <SheetClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </SheetClose>
            <Button type="submit" disabled={registerMutation.isPending}>
              {registerMutation.isPending ? "Saving…" : "Capture registration"}
            </Button>
          </SheetFooter>
        </form>
        <DuplicateMatchesDialog
          {...duplicates.dialogProps}
          pending={registerMutation.isPending}
        />
      </SheetContent>
    </Sheet>
  )
}
