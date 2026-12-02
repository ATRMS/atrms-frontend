"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { activateTaxOffice } from "@/features/tax-offices/api/tax-offices-api"
import { errorText } from "@/lib/api/describe-error"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"

export function useActivateTaxOfficeMutation(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => activateTaxOffice(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.masterData.taxOfficesRoot(),
      })
      notify.success("Tax office activated.")
    },
    onError: (error: unknown) => {
      notify.error(errorText(error))
    },
  })
}
