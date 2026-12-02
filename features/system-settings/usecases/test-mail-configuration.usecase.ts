"use client"

import { useMutation } from "@tanstack/react-query"

import { testMailConfiguration } from "@/features/system-settings/api/system-settings-api"
import { errorText } from "@/lib/api/describe-error"
import { notify } from "@/lib/notify"

export function useTestMailConfigurationMutation() {
  return useMutation({
    mutationFn: testMailConfiguration,
    onSuccess: () => notify.success("Test email sent successfully."),
    onError: (error: unknown) => {
      notify.error(errorText(error))
    },
  })
}
