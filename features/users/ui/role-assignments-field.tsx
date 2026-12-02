"use client"

import { useQuery } from "@tanstack/react-query"
import { PlusIcon, TrashIcon } from "lucide-react"
import { useFieldArray, useWatch, type Control } from "react-hook-form"

import { emptyRoleAssignment } from "@/features/users/schemas"
import { FormField } from "@/components/shared/form-field"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  regionsReferenceQueryOptions,
  rolesReferenceSelectQueryOptions,
  taxOfficesReferenceSelectQueryOptions,
} from "@/lib/query/admin-reference-select-queries"

type WithRoles = {
  roles: {
    roleCode: string
    scopeType: "STATE" | "REGION" | "OFFICE"
    scopeId: string
  }[]
}

/**
 * The user's roles, each with where it applies: the whole state, one region or one tax office.
 * A user may hold several (Epic 06E); the backend takes them as `roles`.
 */
export function RoleAssignmentsField<T extends WithRoles>({
  control,
  disabled,
  error,
}: {
  control: Control<T>
  disabled?: boolean
  error?: string
}) {
  const c = control as unknown as Control<WithRoles>
  const { fields, append, remove } = useFieldArray({
    control: c,
    name: "roles",
  })
  const rows = useWatch({ control: c, name: "roles" })
  const { data: roles = [] } = useQuery(rolesReferenceSelectQueryOptions())
  const { data: regions = [] } = useQuery(regionsReferenceQueryOptions())
  const { data: offices = [] } = useQuery(
    taxOfficesReferenceSelectQueryOptions()
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">Roles</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || fields.length >= 20}
          onClick={() => append(emptyRoleAssignment)}
        >
          <PlusIcon data-icon="inline-start" />
          Add role
        </Button>
      </div>
      {error ? <FieldError>{error}</FieldError> : null}
      {fields.map((row, index) => {
        const scopeType = rows?.[index]?.scopeType ?? "STATE"
        const places =
          scopeType === "REGION"
            ? regions.map((r) => ({ id: r.id, label: r.name }))
            : offices
                .filter((o) => o.isActive)
                .map((o) => ({ id: o.id, label: `${o.code} — ${o.name}` }))
        return (
          <div
            key={row.id}
            className="flex flex-col gap-3 rounded-lg border p-3"
          >
            <FormField
              control={c}
              name={`roles.${index}.roleCode`}
              label="Role"
              required
              render={({ field, fieldState }) => (
                <Select
                  value={field.value || undefined}
                  onValueChange={field.onChange}
                  disabled={disabled}
                >
                  <SelectTrigger aria-invalid={fieldState.invalid}>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {roles.map((r) => (
                        <SelectItem key={r.id} value={r.code}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              )}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                control={c}
                name={`roles.${index}.scopeType`}
                label="Applies to"
                required
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={disabled}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="STATE">The whole state</SelectItem>
                        <SelectItem value="REGION">One region</SelectItem>
                        <SelectItem value="OFFICE">One tax office</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                )}
              />
              {scopeType !== "STATE" ? (
                <FormField
                  control={c}
                  name={`roles.${index}.scopeId`}
                  label={scopeType === "REGION" ? "Region" : "Tax office"}
                  required
                  render={({ field, fieldState }) => (
                    <Select
                      value={field.value || undefined}
                      onValueChange={field.onChange}
                      disabled={disabled}
                    >
                      <SelectTrigger aria-invalid={fieldState.invalid}>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {places.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  )}
                />
              ) : null}
            </div>
            <div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled || fields.length === 1}
                onClick={() => remove(index)}
              >
                <TrashIcon data-icon="inline-start" />
                Remove role
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
