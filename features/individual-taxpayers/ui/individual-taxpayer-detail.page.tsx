"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"

import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import {
  fetchIndividualTaxpayer,
  updateIndividualTaxpayer,
} from "@/features/individual-taxpayers/api/individual-taxpayers-api"
import { applyIndividualFormError } from "@/features/individual-taxpayers/lib/form-errors"
import {
  formatNaira,
  genderLabel,
  maritalStatusLabel,
} from "@/features/individual-taxpayers/lib/individual-taxpayer-display"
import {
  buildIndividualUpdatePayload,
  individualToFormValues,
} from "@/features/individual-taxpayers/lib/register-payload"
import {
  individualFormSchema,
  type IndividualFormInput,
  type IndividualFormValues,
} from "@/features/individual-taxpayers/schemas"
import type {
  IndividualTaxpayer,
  UpdateIndividualTaxpayerPayload,
} from "@/features/individual-taxpayers/types"
import { IndividualFormFields } from "@/features/individual-taxpayers/ui/individual-form-fields"
import { useUpdateIndividualTaxpayerMutation } from "@/features/individual-taxpayers/usecases/update-individual-taxpayer.usecase"
import { employerLabel } from "@/features/taxpayers/lib/employer-select"
import { taxIdHref } from "@/features/taxpayers/lib/taxpayer-display"
import { canEditTaxpayer } from "@/features/taxpayers/lib/taxpayer-permissions"
import { registryUnavailable } from "@/features/taxpayers/lib/taxpayer-errors"
import {
  DuplicateMatchesDialog,
  useDuplicateDialog,
} from "@/features/taxpayers/ui/duplicate-matches-dialog"
import { RegistryUnavailableAlert } from "@/features/taxpayers/ui/registry-check"
import { editRefusal } from "@/features/taxpayers/lib/change-info"
import {
  ChangeInfoFields,
  useChangeInfo,
} from "@/features/taxpayers/ui/change-info-fields"
import { TaxpayerDetailTabs } from "@/features/taxpayers/ui/taxpayer-detail-tabs"
import { TaxpayerHeader } from "@/features/taxpayers/ui/taxpayer-header"
import { AcceptedMatches } from "@/features/taxpayers/ui/accepted-matches"
import { RegistrationActionBar } from "@/features/taxpayers/ui/registration-action-bar"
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
import { professionsActiveReferenceQueryOptions } from "@/lib/query/admin-reference-select-queries"
import { lookupsQueryOptions } from "@/lib/query/lookups"
import { LoadError } from "@/components/shared/load-error"

function fullName(d: IndividualTaxpayer): string {
  return [d.firstName, d.middleName, d.lastName].filter(Boolean).join(" ")
}

function DetailLoaded({ detail }: { detail: IndividualTaxpayer }) {
  const can = useAuthStore((s) => s.hasPermission)
  const { data: professions = [] } = useQuery(
    professionsActiveReferenceQueryOptions()
  )
  const { data: lookups } = useQuery(lookupsQueryOptions(["lgas"]))
  const updateMutation = useUpdateIndividualTaxpayerMutation(detail.id)
  const [editing, setEditing] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [registryDown, setRegistryDown] = useState(false)
  const duplicates = useDuplicateDialog()
  const approved = detail.registrationStatus === "APPROVED"
  const changeInfo = useChangeInfo(approved)
  const lockIdentity = approved && !can(PermissionCodes.taxpayerChangeIdentity)

  const form = useForm<IndividualFormInput, unknown, IndividualFormValues>({
    resolver: zodResolver(individualFormSchema),
    defaultValues: individualToFormValues(detail),
  })

  useEffect(() => {
    if (!editing) form.reset(individualToFormValues(detail))
  }, [detail, editing, form])

  const professionLabel = useMemo(() => {
    const p = professions.find((x) => x.id === detail.professionId)
    return p ? `${p.code} — ${p.name}` : undefined
  }, [detail.professionId, professions])
  const lgaName = lookups?.lgas.find((l) => l.id === detail.lgaId)?.name

  const editable = canEditTaxpayer(detail.registrationStatus, can)

  function save(values: IndividualFormValues) {
    const patch = buildIndividualUpdatePayload(detail, values)
    if (Object.keys(patch).length === 0) {
      notify.info("No changes to save.")
      return
    }
    const about = changeInfo.payload()
    if (!about) return
    send({ ...patch, ...about })
  }

  function startEditing() {
    changeInfo.reset()
    setEditing(true)
  }

  /** Saves the edit; a duplicate opens the dialog, which can save it again with a reason. */
  function send(patch: UpdateIndividualTaxpayerPayload) {
    setFormError(null)
    setRegistryDown(false)
    updateMutation.mutate(patch, {
      onSuccess: () => {
        duplicates.close()
        setEditing(false)
      },
      onError: (error) => {
        const err = normaliseError(error)
        const resend = (reason: string) =>
          send({ ...patch, duplicateOverride: { reason } })
        if (duplicates.handleError(err, resend)) return
        if (changeInfo.applyServerError(err)) return
        const refusal = editRefusal(err)
        if (refusal) {
          setFormError(refusal)
          return
        }
        setRegistryDown(registryUnavailable(err))
        setFormError(applyIndividualFormError(err, form.setError))
      },
    })
  }

  return (
    <>
      <BackLink href="/admin/taxpayers/individuals">
        Individual taxpayers
      </BackLink>

      <TaxpayerHeader
        taxpayerId={detail.id}
        name={fullName(detail)}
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
          acceptMatches={(reason) =>
            updateIndividualTaxpayer(detail.id, {
              duplicateOverride: { reason },
            })
          }
        />
      </div>

      <TaxpayerDetailTabs taxpayerId={detail.id} approved={approved}>
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold tracking-tight">Particulars</h2>

          {editing ? (
            <form
              className="flex flex-col gap-8"
              onSubmit={form.handleSubmit(save)}
              noValidate
            >
              {formError ? (
                <Alert variant="destructive">
                  <AlertDescription>{formError}</AlertDescription>
                </Alert>
              ) : null}
              {registryDown ? (
                <RegistryUnavailableAlert pending={updateMutation.isPending} />
              ) : null}
              <IndividualFormFields
                control={form.control}
                lockIdentity={lockIdentity}
                idPrefix="individual-detail"
                professionLabel={professionLabel}
                employer={detail.employer}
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
                    form.reset(individualToFormValues(detail))
                    setFormError(null)
                    setRegistryDown(false)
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
                label="First name"
                value={detail.firstName}
              />
              <ProfileReadOnlyField
                label="Middle name"
                value={detail.middleName || "—"}
              />
              <ProfileReadOnlyField label="Last name" value={detail.lastName} />
              <ProfileReadOnlyField
                label="Date of birth"
                value={detail.dateOfBirth || "—"}
              />
              <ProfileReadOnlyField
                label="Gender"
                value={genderLabel(detail.gender)}
              />
              <ProfileReadOnlyField
                label="Marital status"
                value={maritalStatusLabel(detail.maritalStatus)}
              />
              <ProfileReadOnlyField
                label="Nationality"
                value={detail.nationality || "—"}
              />
              <ProfileReadOnlyField label="NIN" value={detail.nin || "—"} />
              <ProfileReadOnlyField label="BVN" value={detail.bvn || "—"} />
              <ProfileReadOnlyField label="Phone" value={detail.phone || "—"} />
              <ProfileReadOnlyField label="Email" value={detail.email || "—"} />
              <ProfileReadOnlyField
                label="Address"
                value={
                  <span className="whitespace-pre-wrap">
                    {detail.address || "—"}
                  </span>
                }
              />
              <ProfileReadOnlyField
                label="LGA of the address"
                value={lgaName ?? "—"}
              />
              <ProfileReadOnlyField
                label="LGA of origin"
                value={detail.lgaOfOrigin || "—"}
              />
              <ProfileReadOnlyField
                label="State of origin"
                value={detail.stateOfOrigin || "—"}
              />
              <ProfileReadOnlyField
                label="Tax office"
                value={<TaxOfficeLookup taxOfficeId={detail.taxOfficeId} />}
              />
              <ProfileReadOnlyField
                label="Preferred language"
                value={<LanguageName code={detail.language} />}
              />
              <ProfileReadOnlyField
                label="Profession"
                value={professionLabel ?? "—"}
              />
              <ProfileReadOnlyField
                label="Employer"
                value={
                  detail.employer ? (
                    <Link
                      href={taxIdHref(detail.employer.taxId)}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {employerLabel(detail.employer)}
                    </Link>
                  ) : (
                    "—"
                  )
                }
              />
              <ProfileReadOnlyField
                label="Annual income"
                value={formatNaira(detail.annualIncome)}
              />
            </dl>
          )}
        </section>
      </TaxpayerDetailTabs>
      <DuplicateMatchesDialog
        {...duplicates.dialogProps}
        pending={updateMutation.isPending}
      />
    </>
  )
}

export function IndividualTaxpayerDetailPage({
  taxpayerId,
}: {
  taxpayerId: string
}) {
  const detailQuery = useQuery({
    queryKey: queryKeys.taxpayers.record(taxpayerId),
    queryFn: () => fetchIndividualTaxpayer(taxpayerId),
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
