"use client"

import { useQuery } from "@tanstack/react-query"
import { useWatch, type Control } from "react-hook-form"

import { getLanguages } from "@/features/authentication/actions/session.actions"
import type { IndividualFormInput } from "@/features/individual-taxpayers/schemas"
import { DobPicker } from "@/features/individual-taxpayers/ui/dob-picker"
import { loadActiveProfessionsAsyncOptions } from "@/features/professions/lib/async-command-select-options"
import {
  employerLabel,
  loadEmployerOptions,
} from "@/features/taxpayers/lib/employer-select"
import { ninCheckRequest } from "@/features/taxpayers/lib/registry-check"
import {
  RegistryCheckButton,
  RegistryCheckResult,
  useRegistryCheck,
} from "@/features/taxpayers/ui/registry-check"
import { IdentityLock } from "@/features/taxpayers/ui/change-info-fields"
import { AsyncCommandSelect } from "@/components/shared/async-command-select"
import { FormField } from "@/components/shared/form-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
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

/** Radix Select can't hold an empty value, so "the state's default" has its own. */
const DEFAULT_LANGUAGE = "__default__"

/**
 * Every field of an individual's particulars (TASK-F804), shared by the register sheet and the
 * edit form. `professionLabel` and `employer` name the current choice before the options load; the
 * saved employer keeps its name even when it is no longer active (TASK-F812).
 */
export function IndividualFormFields({
  control,
  professionLabel,
  employer,
  idPrefix,
  lockIdentity = false,
}: {
  control: Control<IndividualFormInput>
  professionLabel?: string
  employer?: { taxId: string; name: string } | null
  idPrefix: string
  /** An approved taxpayer's names and NIN, for a user without taxpayer:change-identity. */
  lockIdentity?: boolean
}) {
  const { data: taxOffices = [], isPending: taxOfficesPending } = useQuery(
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
  const [nin, firstName, lastName, dateOfBirth] = useWatch({
    control,
    name: ["nin", "firstName", "lastName", "dateOfBirth"],
  })
  const ninCheck = useRegistryCheck(
    ninCheckRequest({ nin, firstName, lastName, dateOfBirth })
  )
  const sortedOffices = [...taxOffices].sort((a, b) =>
    a.name.localeCompare(b.name)
  )
  const lgas = lookups?.lgas ?? []

  return (
    <>
      <FieldGroup className="gap-4">
        <p className="text-sm font-semibold">Identity</p>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={control}
            name="firstName"
            label="First name"
            labelAddon={lockIdentity ? <IdentityLock /> : undefined}
            required
            render={({ field, fieldState }) => (
              <Input
                {...field}
                autoComplete="given-name"
                disabled={lockIdentity}
                aria-invalid={fieldState.invalid}
              />
            )}
          />
          <FormField
            control={control}
            name="middleName"
            label="Middle name"
            labelAddon={lockIdentity ? <IdentityLock /> : undefined}
            render={({ field, fieldState }) => (
              <Input
                {...field}
                autoComplete="additional-name"
                disabled={lockIdentity}
                aria-invalid={fieldState.invalid}
              />
            )}
          />
          <FormField
            control={control}
            name="lastName"
            label="Last name"
            labelAddon={lockIdentity ? <IdentityLock /> : undefined}
            required
            render={({ field, fieldState }) => (
              <Input
                {...field}
                autoComplete="family-name"
                disabled={lockIdentity}
                aria-invalid={fieldState.invalid}
              />
            )}
          />
          <FormField
            control={control}
            name="dateOfBirth"
            label="Date of birth"
            render={({ field, fieldState }) => (
              <DobPicker
                id={`${idPrefix}-${field.name}`}
                value={field.value}
                onChange={field.onChange}
                invalid={fieldState.invalid}
              />
            )}
          />
          <FormField
            control={control}
            name="gender"
            label="Gender"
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
                    <SelectItem value="MALE">Male</SelectItem>
                    <SelectItem value="FEMALE">Female</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
          <FormField
            control={control}
            name="maritalStatus"
            label="Marital status"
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
                    <SelectItem value="SINGLE">Single</SelectItem>
                    <SelectItem value="MARRIED">Married</SelectItem>
                    <SelectItem value="DIVORCED">Divorced</SelectItem>
                    <SelectItem value="WIDOWED">Widowed</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
          <FormField
            control={control}
            name="nationality"
            label="Nationality"
            render={({ field, fieldState }) => (
              <Input {...field} aria-invalid={fieldState.invalid} />
            )}
          />
        </div>
      </FieldGroup>

      <FieldGroup className="gap-4 border-t pt-6">
        <p className="text-sm font-semibold">Identification</p>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={control}
            name="nin"
            label="NIN"
            labelAddon={lockIdentity ? <IdentityLock /> : undefined}
            required
            description="11 digits. Checked with the NIN registry when saved; Check asks it now, with the names and date of birth."
            render={({ field, fieldState }) => (
              <div className="flex flex-col gap-2">
                <InputGroup>
                  <InputGroupInput
                    {...field}
                    id={field.name}
                    inputMode="numeric"
                    maxLength={11}
                    disabled={lockIdentity}
                    aria-invalid={fieldState.invalid}
                  />
                  <InputGroupAddon align="inline-end">
                    <RegistryCheckButton
                      state={ninCheck}
                      label="Check the NIN with the registry"
                    />
                  </InputGroupAddon>
                </InputGroup>
                <RegistryCheckResult state={ninCheck} />
              </div>
            )}
          />
          <FormField
            control={control}
            name="bvn"
            label="BVN"
            render={({ field, fieldState }) => (
              <Input
                {...field}
                inputMode="numeric"
                maxLength={11}
                aria-invalid={fieldState.invalid}
              />
            )}
          />
        </div>
      </FieldGroup>

      <FieldGroup className="gap-4 border-t pt-6">
        <p className="text-sm font-semibold">Contact and address</p>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={control}
            name="phone"
            label="Phone"
            required
            render={({ field, fieldState }) => (
              <Input
                {...field}
                type="tel"
                autoComplete="tel"
                aria-invalid={fieldState.invalid}
              />
            )}
          />
          <FormField
            control={control}
            name="email"
            label="Email"
            render={({ field, fieldState }) => (
              <Input
                {...field}
                type="email"
                autoComplete="email"
                aria-invalid={fieldState.invalid}
              />
            )}
          />
        </div>
        <FormField
          control={control}
          name="address"
          label="Address"
          required
          render={({ field, fieldState }) => (
            <Textarea
              {...field}
              autoComplete="street-address"
              aria-invalid={fieldState.invalid}
            />
          )}
        />
        <FormField
          control={control}
          name="lgaId"
          label="LGA of the address"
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
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={control}
            name="lgaOfOrigin"
            label="LGA of origin"
            render={({ field, fieldState }) => (
              <Input {...field} aria-invalid={fieldState.invalid} />
            )}
          />
          <FormField
            control={control}
            name="stateOfOrigin"
            label="State of origin"
            render={({ field, fieldState }) => (
              <Input {...field} aria-invalid={fieldState.invalid} />
            )}
          />
        </div>
      </FieldGroup>

      <FieldGroup className="gap-4 border-t pt-6">
        <p className="text-sm font-semibold">Tax office and classification</p>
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
                disabled={taxOfficesPending || sortedOffices.length === 0}
              >
                <SelectTrigger aria-invalid={fieldState.invalid}>
                  <SelectValue placeholder="Select tax office" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {sortedOffices.map((o) => (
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
            description="Notices are sent in this language."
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
        <FormField
          control={control}
          name="professionId"
          label="Profession"
          required
          render={({ field, fieldState }) => (
            <AsyncCommandSelect
              value={field.value ?? ""}
              onValueChange={field.onChange}
              placeholder="Search professions…"
              queryKeyPrefix={[
                ...queryKeys.masterData.professionsRoot(),
                "async-select",
                idPrefix,
              ]}
              loadOptions={loadActiveProfessionsAsyncOptions}
              displayLabel={professionLabel}
              aria-invalid={fieldState.invalid}
            />
          )}
        />
        <FormField
          control={control}
          name="employerTaxId"
          label="Employer"
          description="An approved, active company or State Agency, found by name or Tax ID."
          render={({ field, fieldState }) => (
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <AsyncCommandSelect
                  value={field.value ?? ""}
                  onValueChange={field.onChange}
                  placeholder="Search employers…"
                  queryKeyPrefix={[
                    ...queryKeys.taxpayers.lists(),
                    "employer-select",
                  ]}
                  loadOptions={loadEmployerOptions}
                  // The saved employer's name, only while it is still the one chosen.
                  displayLabel={
                    employer && field.value === employer.taxId
                      ? employerLabel(employer)
                      : undefined
                  }
                  aria-invalid={fieldState.invalid}
                />
              </div>
              {field.value ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => field.onChange("")}
                >
                  No employer
                </Button>
              ) : null}
            </div>
          )}
        />
        <FormField
          control={control}
          name="annualIncome"
          label="Annual income (NGN)"
          render={({ field, fieldState }) => (
            <Input
              {...field}
              inputMode="decimal"
              placeholder="3600000.00"
              aria-invalid={fieldState.invalid}
            />
          )}
        />
      </FieldGroup>
    </>
  )
}
