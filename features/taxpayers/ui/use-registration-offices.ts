"use client"

import { useQuery } from "@tanstack/react-query"
import { useEffect } from "react"
import {
  useController,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form"

import { useAuthStore } from "@/features/authentication/store/auth-store"
import { officesInScope } from "@/features/taxpayers/lib/registration-offices"
import { taxOfficesActiveReferenceQueryOptions } from "@/lib/query/admin-reference-select-queries"

/**
 * The tax offices a registration form offers: only those the signed-in officer's roles cover.
 * When exactly one is left and the field is empty, it is chosen for them.
 */
export function useRegistrationOffices<T extends FieldValues>(
  control: Control<T>,
  name: Path<T>
) {
  const roles = useAuthStore((state) => state.user?.roleScopes)
  const { data: taxOffices = [], isPending } = useQuery(
    taxOfficesActiveReferenceQueryOptions()
  )
  const { field } = useController({ control, name })
  const current = typeof field.value === "string" ? field.value : ""
  const offices = officesInScope(taxOffices, roles, current || undefined)
  const only = offices.length === 1 ? offices[0].id : null
  const { onChange } = field

  useEffect(() => {
    if (only && !current) onChange(only)
  }, [only, current, onChange])

  return { offices, isPending }
}
