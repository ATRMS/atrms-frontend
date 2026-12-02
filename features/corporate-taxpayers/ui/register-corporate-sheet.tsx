"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"

import { applyCorporateFormError } from "@/features/corporate-taxpayers/lib/form-errors"
import { toRegisterCorporatePayload } from "@/features/corporate-taxpayers/lib/register-payload"
import {
  corporateFormSchema,
  emptyCorporateForm,
  type CorporateFormInput,
  type CorporateFormValues,
} from "@/features/corporate-taxpayers/schemas"
import { CorporateFormFields } from "@/features/corporate-taxpayers/ui/corporate-form-fields"
import { useRegisterCorporateTaxpayerMutation } from "@/features/corporate-taxpayers/usecases/register-corporate-taxpayer.usecase"
import { taxpayerHref } from "@/features/taxpayers/lib/taxpayer-display"
import { registryUnavailable } from "@/features/taxpayers/lib/taxpayer-errors"
import {
  DuplicateMatchesDialog,
  useDuplicateDialog,
} from "@/features/taxpayers/ui/duplicate-matches-dialog"
import { RegistryUnavailableAlert } from "@/features/taxpayers/ui/registry-check"
import type { RegisterCorporatePayload } from "@/features/corporate-taxpayers/types"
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

export type RegisterCorporateSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Captures a corporate's registration; the Tax ID comes when a supervisor approves it. */
export function RegisterCorporateSheet({
  open,
  onOpenChange,
}: RegisterCorporateSheetProps) {
  const router = useRouter()
  const registerMutation = useRegisterCorporateTaxpayerMutation()
  const [formError, setFormError] = useState<string | null>(null)
  const [registryDown, setRegistryDown] = useState(false)
  const duplicates = useDuplicateDialog()

  const form = useForm<CorporateFormInput, unknown, CorporateFormValues>({
    resolver: zodResolver(corporateFormSchema),
    defaultValues: emptyCorporateForm,
  })

  useEffect(() => {
    if (open) {
      form.reset(emptyCorporateForm)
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
  function send(payload: RegisterCorporatePayload) {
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
        setFormError(applyCorporateFormError(err, form.setError))
      },
    })
  }

  function onSubmit(values: CorporateFormValues) {
    send(toRegisterCorporatePayload(values))
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="right"
        showCloseButton
        className="flex w-full flex-col gap-0 overflow-hidden p-0 data-[side=right]:sm:max-w-xl data-[side=right]:md:max-w-2xl"
      >
        <SheetHeader className="border-b">
          <SheetTitle>Register corporate taxpayer</SheetTitle>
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
            <CorporateFormFields
              control={form.control}
              idPrefix="register-corporate"
              directorsError={
                form.formState.errors.directors?.root?.message ??
                form.formState.errors.directors?.message
              }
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
