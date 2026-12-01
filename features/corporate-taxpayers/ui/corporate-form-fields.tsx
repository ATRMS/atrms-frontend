"use client"

import { useQuery } from "@tanstack/react-query"
import { PlusIcon, TrashIcon } from "lucide-react"
import { useFieldArray, useWatch, type Control } from "react-hook-form"

import { getLanguages } from "@/features/authentication/actions/session.actions"
import { loadActiveBusinessLinesAsyncOptions } from "@/features/business-lines/lib/async-command-select-options"
import { COMPANY_TYPES } from "@/features/corporate-taxpayers/lib/corporate-taxpayer-display"
import {
  emptyDirector,
  type CorporateFormInput,
} from "@/features/corporate-taxpayers/schemas"
import { IncorporationDatePicker } from "@/features/corporate-taxpayers/ui/incorporation-date-picker"
import { cacCheckRequest } from "@/features/taxpayers/lib/registry-check"
import {
  RegistryCheckButton,
  RegistryCheckResult,
  useRegistryCheck,
} from "@/features/taxpayers/ui/registry-check"
import { IdentityLock } from "@/features/taxpayers/ui/change-info-fields"
import { AsyncCommandSelect } from "@/components/shared/async-command-select"
import { FormField } from "@/components/shared/form-field"
import { IsoDatePicker } from "@/components/shared/iso-date-picker"
import { Button } from "@/components/ui/button"
import { FieldError, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { queryKeys } from "@/lib/query-keys"
import { taxOfficesActiveReferenceQueryOptions } from "@/lib/query/admin-reference-select-queries"
import { lookupsQueryOptions } from "@/lib/query/lookups"

const DEFAULT_LANGUAGE = "__default__"

/** Every field of a corporate's particulars (TASK-F805), shared by the register sheet and the edit form. */
export function CorporateFormFields({
  control,
  businessLineLabel,
  idPrefix,
  directorsError,
  lockIdentity = false,
}: {
  control: Control<CorporateFormInput>
  businessLineLabel?: string
  idPrefix: string
  directorsError?: string
  /** An approved taxpayer's company name and CAC number, for a user without taxpayer:change-identity. */
  lockIdentity?: boolean
}) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "directors",
  })
  const { data: taxOffices = [], isPending: officesPending } = useQuery(
    taxOfficesActiveReferenceQueryOptions()
  )
  const { data: lookups, isPending: lgasPending } = useQuery(
    lookupsQueryOptions(["lgas"])
  )
  const { data: languages } = useQuery({
    queryKey: queryKeys.languages.all,
    queryFn: getLanguages,
    staleTime: 5 * 60 * 1000,
  })
  const [cacNumber, companyName] = useWatch({
    control,
    name: ["cacNumber", "companyName"],
  })
  const cacCheck = useRegistryCheck(cacCheckRequest({ cacNumber, companyName }))
  const offices = [...taxOffices].sort((a, b) => a.name.localeCompare(b.name))
  const lgas = lookups?.lgas ?? []

  return (
    <>
      <FieldGroup className="gap-4">
        <p className="text-sm font-semibold">Company</p>
        <FormField
          control={control}
          name="companyName"
          label="Company name"
          labelAddon={lockIdentity ? <IdentityLock /> : undefined}
          required
          render={({ field, fieldState }) => (
            <Input
              {...field}
              autoComplete="organization"
              disabled={lockIdentity}
              aria-invalid={fieldState.invalid}
            />
          )}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={control}
            name="cacNumber"
            label="CAC number"
            labelAddon={lockIdentity ? <IdentityLock /> : undefined}
            required
            description="The CAC RC number. Checked with the registry when saved; Check asks it now, with the company name."
            render={({ field, fieldState }) => (
              <div className="flex flex-col gap-2">
                <InputGroup>
                  <InputGroupInput
                    {...field}
                    id={field.name}
                    disabled={lockIdentity}
                    aria-invalid={fieldState.invalid}
                  />
                  <InputGroupAddon align="inline-end">
                    <RegistryCheckButton
                      state={cacCheck}
                      label="Check the CAC number with the registry"
                    />
                  </InputGroupAddon>
                </InputGroup>
                <RegistryCheckResult state={cacCheck} />
              </div>
            )}
          />
          <FormField
            control={control}
            name="businessRegistrationNumber"
            label="Business registration number"
            render={({ field, fieldState }) => (
              <Input {...field} aria-invalid={fieldState.invalid} />
            )}
          />
          <FormField
            control={control}
            name="companyType"
            label="Company type"
            render={({ field, fieldState }) => (
              <Select
                value={field.value || undefined}
                onValueChange={field.onChange}
              >
                <SelectTrigger aria-invalid={fieldState.invalid}>
                  <SelectValue placeholder="Not given" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {COMPANY_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
          <FormField
            control={control}
            name="dateOfIncorporation"
            label="Date of incorporation"
            render={({ field, fieldState }) => (
              <IncorporationDatePicker
                id={`${idPrefix}-${field.name}`}
                value={field.value}
                onChange={field.onChange}
                invalid={fieldState.invalid}
              />
            )}
          />
        </div>
        <FormField
          control={control}
          name="businessLineId"
          label="Business line"
          required
          description="The sector is taken from the business line."
          render={({ field, fieldState }) => (
            <AsyncCommandSelect
              value={field.value ?? ""}
              onValueChange={field.onChange}
              placeholder="Search business lines…"
              queryKeyPrefix={[
                ...queryKeys.masterData.all,
                "business-lines",
                "async-select",
                idPrefix,
              ]}
              loadOptions={loadActiveBusinessLinesAsyncOptions}
              displayLabel={businessLineLabel}
              aria-invalid={fieldState.invalid}
            />
          )}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={control}
            name="annualTurnover"
            label="Annual turnover (NGN)"
            render={({ field, fieldState }) => (
              <Input
                {...field}
                inputMode="decimal"
                placeholder="50000000.00"
                aria-invalid={fieldState.invalid}
              />
            )}
          />
          <FormField
            control={control}
            name="employeeCount"
            label="Number of employees"
            render={({ field, fieldState }) => (
              <Input
                {...field}
                inputMode="numeric"
                aria-invalid={fieldState.invalid}
              />
            )}
          />
        </div>
      </FieldGroup>

      <FieldGroup className="gap-4 border-t pt-6">
        <p className="text-sm font-semibold">Addresses and contact</p>
        <FormField
          control={control}
          name="registeredAddress"
          label="Registered address"
          required
          render={({ field, fieldState }) => (
            <Textarea {...field} aria-invalid={fieldState.invalid} />
          )}
        />
        <FormField
          control={control}
          name="lgaId"
          label="LGA of the registered address"
          required
          render={({ field, fieldState }) => (
            <Select
              value={field.value || undefined}
              onValueChange={field.onChange}
              disabled={lgasPending || lgas.length === 0}
            >
              <SelectTrigger aria-invalid={fieldState.invalid}>
                <SelectValue
                  placeholder={
                    lgas.length === 0 && !lgasPending
                      ? "No LGAs set up"
                      : "Select LGA"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {lgas.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          )}
        />
        <FormField
          control={control}
          name="operatingAddress"
          label="Operating address"
          render={({ field, fieldState }) => (
            <Textarea {...field} aria-invalid={fieldState.invalid} />
          )}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={control}
            name="phone"
            label="Company phone"
            render={({ field, fieldState }) => (
              <Input {...field} type="tel" aria-invalid={fieldState.invalid} />
            )}
          />
          <FormField
            control={control}
            name="email"
            label="Company email"
            render={({ field, fieldState }) => (
              <Input
                {...field}
                type="email"
                aria-invalid={fieldState.invalid}
              />
            )}
          />
          <FormField
            control={control}
            name="contactName"
            label="Contact person"
            required
            render={({ field, fieldState }) => (
              <Input {...field} aria-invalid={fieldState.invalid} />
            )}
          />
          <FormField
            control={control}
            name="contactPhone"
            label="Contact phone"
            required
            render={({ field, fieldState }) => (
              <Input {...field} type="tel" aria-invalid={fieldState.invalid} />
            )}
          />
          <FormField
            control={control}
            name="contactEmail"
            label="Contact email"
            render={({ field, fieldState }) => (
              <Input
                {...field}
                type="email"
                aria-invalid={fieldState.invalid}
              />
            )}
          />
        </div>
      </FieldGroup>

      <FieldGroup className="gap-4 border-t pt-6">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Directors</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append(emptyDirector)}
          >
            <PlusIcon data-icon="inline-start" />
            Add director
          </Button>
        </div>
        {directorsError ? <FieldError>{directorsError}</FieldError> : null}
        {fields.map((row, index) => (
          <div
            key={row.id}
            className="flex flex-col gap-3 rounded-lg border p-3"
          >
            <div className="grid gap-3 md:grid-cols-2">
              <FormField
                control={control}
                name={`directors.${index}.fullName`}
                label="Full name"
                required
                render={({ field, fieldState }) => (
                  <Input {...field} aria-invalid={fieldState.invalid} />
                )}
              />
              <FormField
                control={control}
                name={`directors.${index}.position`}
                label="Position"
                required
                render={({ field, fieldState }) => (
                  <Input {...field} aria-invalid={fieldState.invalid} />
                )}
              />
              <FormField
                control={control}
                name={`directors.${index}.nin`}
                label="NIN"
                render={({ field, fieldState }) => (
                  <Input
                    {...field}
                    inputMode="numeric"
                    maxLength={11}
                    aria-invalid={fieldState.invalid}
                  />
                )}
              />
              <FormField
                control={control}
                name={`directors.${index}.appointedOn`}
                label="Appointed on"
                render={({ field, fieldState }) => (
                  <IsoDatePicker
                    id={`${idPrefix}-director-${index}-appointed`}
                    value={field.value}
                    onChange={field.onChange}
                    invalid={fieldState.invalid}
                    placeholder="Pick a date"
                    disableFuture
                  />
                )}
              />
              <FormField
                control={control}
                name={`directors.${index}.phone`}
                label="Phone"
                render={({ field, fieldState }) => (
                  <Input
                    {...field}
                    type="tel"
                    aria-invalid={fieldState.invalid}
                  />
                )}
              />
              <FormField
                control={control}
                name={`directors.${index}.email`}
                label="Email"
                render={({ field, fieldState }) => (
                  <Input
                    {...field}
                    type="email"
                    aria-invalid={fieldState.invalid}
                  />
                )}
              />
            </div>
            <div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={fields.length === 1}
                onClick={() => remove(index)}
              >
                <TrashIcon data-icon="inline-start" />
                Remove director
              </Button>
            </div>
          </div>
        ))}
      </FieldGroup>

      <FieldGroup className="gap-4 border-t pt-6">
        <p className="text-sm font-semibold">Tax office</p>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={control}
            name="taxOfficeId"
            label="Tax office"
            required
            render={({ field, fieldState }) => (
              <Select
                value={field.value || undefined}
                onValueChange={field.onChange}
                disabled={officesPending || offices.length === 0}
              >
                <SelectTrigger aria-invalid={fieldState.invalid}>
                  <SelectValue placeholder="Select tax office" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {offices.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.code} — {o.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
          <FormField
            control={control}
            name="language"
            label="Preferred language"
            render={({ field, fieldState }) => (
              <Select
                value={field.value || DEFAULT_LANGUAGE}
                onValueChange={(v) =>
                  field.onChange(v === DEFAULT_LANGUAGE ? "" : v)
                }
              >
                <SelectTrigger aria-invalid={fieldState.invalid}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value={DEFAULT_LANGUAGE}>
                      The state&apos;s default
                    </SelectItem>
                    {(languages?.languages ?? []).map((l) => (
                      <SelectItem key={l.code} value={l.code}>
                        {l.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </FieldGroup>
    </>
  )
}
