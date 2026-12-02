"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { activateTaxType } from "@/features/tax-types/api/tax-types-api"
import { errorText } from "@/lib/api/describe-error"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"

export function useActivateTaxTypeMutation(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => activateTaxType(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.masterData.taxTypesRoot(),
      })
      notify.success("Tax type activated.")
    },
    onError: (error: unknown) => {
      notify.error(errorText(error))
    },
  })
}
