"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { updateStateAgencyTaxpayer } from "@/features/state-agency-taxpayers/api/state-agency-taxpayers-api"
import type { UpdateStateAgencyTaxpayerPayload } from "@/features/state-agency-taxpayers/types"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"

export function useUpdateStateAgencyTaxpayerMutation(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: UpdateStateAgencyTaxpayerPayload) =>
      updateStateAgencyTaxpayer(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.taxpayers.all,
      })
      notify.success("Changes saved.")
    },
  })
}
