"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { deactivateBankAccount } from "@/features/bank-accounts/api/bank-accounts-api"
import { errorText } from "@/lib/api/describe-error"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"

export function useDeactivateBankAccountMutation(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => deactivateBankAccount(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.masterData.bankAccountsRoot(),
      })
      notify.success("Bank account deactivated.")
    },
    onError: (error: unknown) => {
      notify.error(errorText(error))
    },
  })
}
