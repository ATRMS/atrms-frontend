"use client"

import { useQuery } from "@tanstack/react-query"
import type { Control } from "react-hook-form"

import { getLanguages } from "@/features/authentication/actions/session.actions"
import type { StateAgencyFormInput } from "@/features/state-agency-taxpayers/schemas"
import { FormField } from "@/components/shared/form-field"
import { FieldGroup } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { queryKeys } from "@/lib/query-keys"
import { taxOfficesActiveReferenceQueryOptions } from "@/lib/query/admin-reference-select-queries"
import { lookupsQueryOptions } from "@/lib/query/lookups"

const DEFAULT_LANGUAGE = "__default__"

/**
 * The fields of a State Agency registration (TASK-F806). The agency is chosen only when
 * registering; an edit changes the tax office, LGA or language.
 */
export function StateAgencyFormFields({
  control,
  withAgency,
}: {
  control: Control<StateAgencyFormInput>
  withAgency: boolean
}) {
  const { data: taxOffices = [], isPending: officesPending } = useQuery(
    taxOfficesActiveReferenceQueryOptions()
  )
  const { data: lookups, isPending: lookupsPending } = useQuery(
    lookupsQueryOptions(["lgas", "stateAgencies"])
  )
  const { data: languages } = useQuery({
    queryKey: queryKeys.languages.all,
    queryFn: getLanguages,
    staleTime: 5 * 60 * 1000,
  })
  const offices = [...taxOffices].sort((a, b) => a.name.localeCompare(b.name))
  const lgas = lookups?.lgas ?? []
  const agencies = [...(lookups?.stateAgencies ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name)
  )

  return (
    <FieldGroup className="gap-4">
      {withAgency ? (
        <FormField
          control={control}
          name="stateAgencyId"
          label="State Agency"
          description="From the State Agency directory. Its name, accounting officer and address come from there."
          required
          render={({ field, fieldState }) => (
            <Select
              value={field.value || undefined}
              onValueChange={field.onChange}
              disabled={lookupsPending || agencies.length === 0}
            >
              <SelectTrigger aria-invalid={fieldState.invalid}>
                <SelectValue
                  placeholder={
                    agencies.length === 0 && !lookupsPending
                      ? "No State Agencies set up"
                      : "Select State Agency"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {agencies.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.code} — {a.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          )}
        />
      ) : null}
      <FormField
        control={control}
        name="lgaId"
        label="LGA of the agency's address"
        required
        render={({ field, fieldState }) => (
          <Select
            value={field.value || undefined}
            onValueChange={field.onChange}
            disabled={lookupsPending || lgas.length === 0}
          >
            <SelectTrigger aria-invalid={fieldState.invalid}>
              <SelectValue
                placeholder={
                  lgas.length === 0 && !lookupsPending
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
    </FieldGroup>
  )
}
