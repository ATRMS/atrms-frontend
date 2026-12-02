"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"

import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import {
  fetchCorporateTaxpayer,
  updateCorporateTaxpayer,
} from "@/features/corporate-taxpayers/api/corporate-taxpayers-api"
import { companyTypeLabel } from "@/features/corporate-taxpayers/lib/corporate-taxpayer-display"
import { applyCorporateFormError } from "@/features/corporate-taxpayers/lib/form-errors"
import {
  buildCorporateUpdatePayload,
  corporateToFormValues,
} from "@/features/corporate-taxpayers/lib/register-payload"
import {
  corporateFormSchema,
  type CorporateFormInput,
  type CorporateFormValues,
} from "@/features/corporate-taxpayers/schemas"
import type {
  CorporateTaxpayer,
  UpdateCorporateTaxpayerPayload,
} from "@/features/corporate-taxpayers/types"
import { CorporateFormFields } from "@/features/corporate-taxpayers/ui/corporate-form-fields"
import { useUpdateCorporateTaxpayerMutation } from "@/features/corporate-taxpayers/usecases/update-corporate-taxpayer.usecase"
import { formatNaira } from "@/features/individual-taxpayers/lib/individual-taxpayer-display"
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
import { businessLinesReferenceQueryOptions } from "@/lib/query/admin-reference-select-queries"
import { lookupsQueryOptions } from "@/lib/query/lookups"
import { LoadError } from "@/components/shared/load-error"

function DetailLoaded({ detail }: { detail: CorporateTaxpayer }) {
  const can = useAuthStore((s) => s.hasPermission)
  const { data: businessLines = [] } = useQuery(
    businessLinesReferenceQueryOptions()
  )
  const { data: lookups } = useQuery(lookupsQueryOptions(["lgas"]))
  const updateMutation = useUpdateCorporateTaxpayerMutation(detail.id)
  const [editing, setEditing] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [registryDown, setRegistryDown] = useState(false)
  const duplicates = useDuplicateDialog()
  const approved = detail.registrationStatus === "APPROVED"
  const changeInfo = useChangeInfo(approved)
  const lockIdentity = approved && !can(PermissionCodes.taxpayerChangeIdentity)

  const form = useForm<CorporateFormInput, unknown, CorporateFormValues>({
    resolver: zodResolver(corporateFormSchema),
    defaultValues: corporateToFormValues(detail),
  })

  useEffect(() => {
    if (!editing) form.reset(corporateToFormValues(detail))
  }, [detail, editing, form])

  const businessLineLabel = useMemo(() => {
    const b = businessLines.find((x) => x.id === detail.businessLineId)
    return b ? `${b.code} — ${b.name}` : undefined
  }, [detail.businessLineId, businessLines])
  const lgaName = lookups?.lgas.find((l) => l.id === detail.lgaId)?.name

  const editable = canEditTaxpayer(detail.registrationStatus, can)

  function save(values: CorporateFormValues) {
    const patch = buildCorporateUpdatePayload(detail, values)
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
  function send(patch: UpdateCorporateTaxpayerPayload) {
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
        setFormError(applyCorporateFormError(err, form.setError))
      },
    })
  }

  return (
    <>
      <BackLink href="/admin/taxpayers/corporates">
        Corporate taxpayers
      </BackLink>

      <TaxpayerHeader
        taxpayerId={detail.id}
        name={detail.companyName}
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
            updateCorporateTaxpayer(detail.id, {
              duplicateOverride: { reason },
            })
          }
        />
      </div>

      <TaxpayerDetailTabs
        taxpayerId={detail.id}
        approved={approved}
        employerTaxId={detail.taxId}
      >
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
              <CorporateFormFields
                control={form.control}
                lockIdentity={lockIdentity}
                idPrefix="corporate-detail"
                businessLineLabel={businessLineLabel}
                directorsError={
                  form.formState.errors.directors?.root?.message ??
                  form.formState.errors.directors?.message
                }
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
                    form.reset(corporateToFormValues(detail))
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
            <div className="flex flex-col gap-8">
              <dl className="grid gap-6 md:grid-cols-2">
                <ProfileReadOnlyField
                  label="Company name"
                  value={detail.companyName}
                />
                <ProfileReadOnlyField
                  label="CAC number"
                  value={detail.cacNumber || "—"}
                />
                <ProfileReadOnlyField
                  label="Business registration number"
                  value={detail.businessRegistrationNumber || "—"}
                />
                <ProfileReadOnlyField
                  label="Company type"
                  value={companyTypeLabel(detail.companyType)}
                />
                <ProfileReadOnlyField
                  label="Date of incorporation"
                  value={detail.dateOfIncorporation || "—"}
                />
                <ProfileReadOnlyField
                  label="Business line"
                  value={businessLineLabel ?? "—"}
                />
                <ProfileReadOnlyField
                  label="Annual turnover"
                  value={formatNaira(detail.annualTurnover)}
                />
                <ProfileReadOnlyField
                  label="Number of employees"
                  value={
                    detail.employeeCount == null
                      ? "—"
                      : String(detail.employeeCount)
                  }
                />
                <ProfileReadOnlyField
                  label="Registered address"
                  value={
                    <span className="whitespace-pre-wrap">
                      {detail.registeredAddress || "—"}
                    </span>
                  }
                />
                <ProfileReadOnlyField
                  label="LGA of the registered address"
                  value={lgaName ?? "—"}
                />
                <ProfileReadOnlyField
                  label="Operating address"
                  value={
                    <span className="whitespace-pre-wrap">
                      {detail.operatingAddress || "—"}
                    </span>
                  }
                />
                <ProfileReadOnlyField
                  label="Company phone"
                  value={detail.phone || "—"}
                />
                <ProfileReadOnlyField
                  label="Company email"
                  value={detail.email || "—"}
                />
                <ProfileReadOnlyField
                  label="Contact person"
                  value={detail.contactName || "—"}
                />
                <ProfileReadOnlyField
                  label="Contact phone"
                  value={detail.contactPhone || "—"}
                />
                <ProfileReadOnlyField
                  label="Contact email"
                  value={detail.contactEmail || "—"}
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
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold">Directors</h3>
                {detail.directors.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    None recorded.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {detail.directors.map((d) => (
                      <li key={d.id ?? d.fullName} className="text-sm">
                        <span className="font-medium">{d.fullName}</span>,{" "}
                        {d.position}
                        {d.appointedOn ? ` (since ${d.appointedOn})` : ""}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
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

export function CorporateTaxpayerDetailPage({
  taxpayerId,
}: {
  taxpayerId: string
}) {
  const detailQuery = useQuery({
    queryKey: queryKeys.taxpayers.record(taxpayerId),
    queryFn: () => fetchCorporateTaxpayer(taxpayerId),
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
