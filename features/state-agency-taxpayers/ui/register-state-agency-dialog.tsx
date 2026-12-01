"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"

import { applyStateAgencyFormError } from "@/features/state-agency-taxpayers/lib/form-errors"
import { toRegisterStateAgencyPayload } from "@/features/state-agency-taxpayers/lib/payload"
import {
  emptyStateAgencyForm,
  stateAgencyFormSchema,
  type StateAgencyFormInput,
  type StateAgencyFormValues,
} from "@/features/state-agency-taxpayers/schemas"
import { StateAgencyFormFields } from "@/features/state-agency-taxpayers/ui/state-agency-form-fields"
import { useRegisterStateAgencyTaxpayerMutation } from "@/features/state-agency-taxpayers/usecases/register-state-agency-taxpayer.usecase"
import { taxpayerHref } from "@/features/taxpayers/lib/taxpayer-display"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { normaliseError } from "@/lib/api/client"

export type RegisterStateAgencyDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Registers a State Agency of the directory as a taxpayer; the Tax ID comes on approval. */
export function RegisterStateAgencyDialog({
  open,
  onOpenChange,
}: RegisterStateAgencyDialogProps) {
  const router = useRouter()
  const registerMutation = useRegisterStateAgencyTaxpayerMutation()
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm<StateAgencyFormInput, unknown, StateAgencyFormValues>({
    resolver: zodResolver(stateAgencyFormSchema),
    defaultValues: emptyStateAgencyForm,
  })

  useEffect(() => {
    if (open) form.reset(emptyStateAgencyForm)
  }, [open, form])

  function handleOpenChange(next: boolean) {
    if (!next) setFormError(null)
    onOpenChange(next)
  }

  function onSubmit(values: StateAgencyFormValues) {
    setFormError(null)
    registerMutation.mutate(toRegisterStateAgencyPayload(values), {
      onSuccess: (created) => {
        handleOpenChange(false)
        router.push(taxpayerHref(created))
      },
      onError: (error) =>
        setFormError(
          applyStateAgencyFormError(normaliseError(error), form.setError)
        ),
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Register State Agency</DialogTitle>
          <DialogDescription>
            The registration waits for a Registration Supervisor&apos;s
            approval. The Tax ID is issued when it is approved.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-6"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          {formError ? (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}
          <StateAgencyFormFields control={form.control} withAgency />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={registerMutation.isPending}>
              {registerMutation.isPending ? "Saving…" : "Capture registration"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
