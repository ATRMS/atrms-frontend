"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { registerStateAgencyTaxpayer } from "@/features/state-agency-taxpayers/api/state-agency-taxpayers-api"
import type { RegisterStateAgencyPayload } from "@/features/state-agency-taxpayers/types"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"

export function useRegisterStateAgencyTaxpayerMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: RegisterStateAgencyPayload) =>
      registerStateAgencyTaxpayer(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.taxpayers.all,
      })
      notify.success(
        "Registration captured. A Registration Supervisor must approve it before the Tax ID is issued."
      )
    },
  })
}
