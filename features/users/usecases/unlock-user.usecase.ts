"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { unlockUser } from "@/features/users/api/users-api"
import { errorText } from "@/lib/api/describe-error"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"
import type { ApiError } from "@/types/api"

export function useUnlockUserMutation(userId: string) {
  const queryClient = useQueryClient()

  return useMutation<void, ApiError, void>({
    mutationFn: () => unlockUser(userId),
    onSuccess: () => {
      notify.success("Account unlocked. They can sign in now.")
      void queryClient.invalidateQueries({
        queryKey: queryKeys.users.detail(userId),
      })
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.lists() })
    },
    onError: (error: ApiError) => {
      notify.error(errorText(error))
    },
  })
}
