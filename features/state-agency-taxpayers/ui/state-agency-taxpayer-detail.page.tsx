"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"

import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import { fetchStateAgencyTaxpayer } from "@/features/state-agency-taxpayers/api/state-agency-taxpayers-api"
import { applyStateAgencyFormError } from "@/features/state-agency-taxpayers/lib/form-errors"
import {
  agencyLabel,
  buildStateAgencyUpdatePayload,
  stateAgencyToFormValues,
} from "@/features/state-agency-taxpayers/lib/payload"
import {
  stateAgencyFormSchema,
  type StateAgencyFormInput,
  type StateAgencyFormValues,
} from "@/features/state-agency-taxpayers/schemas"
import type { StateAgencyTaxpayer } from "@/features/state-agency-taxpayers/types"
import { StateAgencyFormFields } from "@/features/state-agency-taxpayers/ui/state-agency-form-fields"
import { useUpdateStateAgencyTaxpayerMutation } from "@/features/state-agency-taxpayers/usecases/update-state-agency-taxpayer.usecase"
import { canEditTaxpayer } from "@/features/taxpayers/lib/taxpayer-permissions"
import { AcceptedMatches } from "@/features/taxpayers/ui/accepted-matches"
import { RegistrationActionBar } from "@/features/taxpayers/ui/registration-action-bar"
import { editRefusal } from "@/features/taxpayers/lib/change-info"
import {
  ChangeInfoFields,
  useChangeInfo,
} from "@/features/taxpayers/ui/change-info-fields"
import { TaxpayerDetailTabs } from "@/features/taxpayers/ui/taxpayer-detail-tabs"
import { TaxpayerHeader } from "@/features/taxpayers/ui/taxpayer-header"
import { LanguageName } from "@/components/shared/language-name"
import { BackLink } from "@/components/shared/back-link"
import { ProfileReadOnlyField } from "@/components/shared/profile-read-only-field"
import { TaxOfficeLookup } from "@/components/shared/tax-office-lookup"
import { PermissionDeniedFallback } from "@/components/layout/permission-denied-fallback"
import { PermissionGate } from "@/components/layout/permission-gate"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { normaliseError } from "@/lib/api/client"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"
import { lookupsQueryOptions } from "@/lib/query/lookups"
import { LoadError } from "@/components/shared/load-error"

function DetailLoaded({ detail }: { detail: StateAgencyTaxpayer }) {
  const can = useAuthStore((s) => s.hasPermission)
  const { data: lookups } = useQuery(lookupsQueryOptions(["lgas"]))
  const updateMutation = useUpdateStateAgencyTaxpayerMutation(detail.id)
  const [editing, setEditing] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const approved = detail.registrationStatus === "APPROVED"
  const changeInfo = useChangeInfo(approved)

  const form = useForm<StateAgencyFormInput, unknown, StateAgencyFormValues>({
    resolver: zodResolver(stateAgencyFormSchema),
    defaultValues: stateAgencyToFormValues(detail),
  })

  useEffect(() => {
    if (!editing) form.reset(stateAgencyToFormValues(detail))
  }, [detail, editing, form])

  const lgaName = lookups?.lgas.find((l) => l.id === detail.lgaId)?.name
  const editable = canEditTaxpayer(detail.registrationStatus, can)

  function save(values: StateAgencyFormValues) {
    const patch = buildStateAgencyUpdatePayload(detail, values)
    if (Object.keys(patch).length === 0) {
      notify.info("No changes to save.")
      return
    }
    const about = changeInfo.payload()
    if (!about) return
    setFormError(null)
    updateMutation.mutate(
      { ...patch, ...about },
      {
        onSuccess: () => setEditing(false),
        onError: (error) => {
          const err = normaliseError(error)
          if (changeInfo.applyServerError(err)) return
          setFormError(
            editRefusal(err) ?? applyStateAgencyFormError(err, form.setError)
          )
        },
      }
    )
  }

  function startEditing() {
    changeInfo.reset()
    setEditing(true)
  }

  return (
    <>
      <BackLink href="/admin/taxpayers/state-agencies">
        State Agency taxpayers
      </BackLink>

      <TaxpayerHeader
        taxpayerId={detail.id}
        name={detail.agencyName}
        taxId={detail.taxId}
        status={detail.status}
        registrationStatus={detail.registrationStatus}
        registeredAt={detail.registeredAt}
        actions={
          // A returned registration's Edit is in the action bar, for its maker only.
          editable && detail.registrationStatus === "APPROVED" && !editing ? (
            <Button type="button" onClick={startEditing}>
              Edit
            </Button>
          ) : null
        }
      />

      <div className="mt-4 flex flex-col gap-4">
        <AcceptedMatches taxpayerId={detail.id} />
        <RegistrationActionBar
          taxpayerId={detail.id}
          registrationStatus={detail.registrationStatus}
          instanceId={detail.instanceId}
          onEdit={startEditing}
        />
      </div>

      <section className="mt-8 flex flex-col gap-4">
        <h2 className="text-lg font-semibold tracking-tight">Agency</h2>
        <p className="text-sm text-muted-foreground">
          These details are the State Agency directory&apos;s. Change them in
          Organisation → State Agencies (MDAs).
        </p>
        <dl className="grid gap-6 md:grid-cols-2">
          <ProfileReadOnlyField label="Agency" value={agencyLabel(detail)} />
          <ProfileReadOnlyField
            label="Accounting officer"
            value={detail.accountingOfficer || "—"}
          />
          <ProfileReadOnlyField
            label="Address"
            value={
              <span className="whitespace-pre-wrap">
                {detail.agencyAddress || "—"}
              </span>
            }
          />
        </dl>
      </section>

      <TaxpayerDetailTabs
        taxpayerId={detail.id}
        approved={approved}
        employerTaxId={detail.taxId}
      >
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold tracking-tight">Registration</h2>

          {editing ? (
            <form
              className="flex max-w-xl flex-col gap-6"
              onSubmit={form.handleSubmit(save)}
              noValidate
            >
              {formError ? (
                <Alert variant="destructive">
                  <AlertDescription>{formError}</AlertDescription>
                </Alert>
              ) : null}
              <StateAgencyFormFields
                control={form.control}
                withAgency={false}
              />
              {approved ? (
                <ChangeInfoFields
                  {...changeInfo.fieldsProps}
                  idPrefix={`${detail.id}-change`}
                />
              ) : null}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    form.reset(stateAgencyToFormValues(detail))
                    setFormError(null)
                    setEditing(false)
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </form>
          ) : (
            <dl className="grid gap-6 md:grid-cols-2">
              <ProfileReadOnlyField
                label="LGA of the agency's address"
                value={lgaName ?? "—"}
              />
              <ProfileReadOnlyField
                label="Tax office"
                value={<TaxOfficeLookup taxOfficeId={detail.taxOfficeId} />}
              />
              <ProfileReadOnlyField
                label="Preferred language"
                value={<LanguageName code={detail.language} />}
              />
            </dl>
          )}
        </section>
      </TaxpayerDetailTabs>
    </>
  )
}

export function StateAgencyTaxpayerDetailPage({
  taxpayerId,
}: {
  taxpayerId: string
}) {
  const detailQuery = useQuery({
    queryKey: queryKeys.taxpayers.record(taxpayerId),
    queryFn: () => fetchStateAgencyTaxpayer(taxpayerId),
  })

  return (
    <PermissionGate
      permission={PermissionCodes.taxpayerRead}
      fallback={<PermissionDeniedFallback resourceLabel="taxpayer profile" />}
    >
      <div className="flex flex-col gap-2 pb-10">
        {detailQuery.isPending ? (
          <div className="flex flex-col gap-4 pt-6">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-32 w-full max-w-xl" />
          </div>
        ) : detailQuery.isError ? (
          <LoadError
            error={detailQuery.error}
            what="this taxpayer"
            onRetry={() => void detailQuery.refetch()}
          />
        ) : (
          <DetailLoaded detail={detailQuery.data} />
        )}
      </div>
    </PermissionGate>
  )
}
