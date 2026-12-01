"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import {
  runRegistrationAction,
  runStatusAction,
} from "@/features/taxpayers/api/taxpayer-actions-api"
import type { RegistrationAction, StatusAction } from "@/lib/api/endpoints"
import { queryKeys } from "@/lib/query-keys"

/** Refetches everything about the taxpayer, every list, and the inbox. */
function useInvalidateTaxpayer(id: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.taxpayers.detail(id),
      }),
      queryClient.invalidateQueries({ queryKey: queryKeys.taxpayers.lists() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.workflow.all }),
    ])
}

export function useRegistrationActionMutation(id: string) {
  const invalidate = useInvalidateTaxpayer(id)
  return useMutation({
    mutationFn: (v: { action: RegistrationAction; remarks?: string }) =>
      runRegistrationAction(id, v.action, v.remarks),
    onSettled: invalidate,
  })
}

export function useStatusActionMutation(id: string) {
  const invalidate = useInvalidateTaxpayer(id)
  return useMutation({
    mutationFn: (v: {
      action: StatusAction
      reason: string
      effectiveDate: string
    }) =>
      runStatusAction(id, v.action, {
        reason: v.reason,
        effectiveDate: v.effectiveDate,
      }),
    onSettled: invalidate,
  })
}
