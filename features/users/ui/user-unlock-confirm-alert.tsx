"use client"

import { ConfirmActionAlert } from "@/components/shared/confirm-action-alert"
import { useUnlockUserMutation } from "@/features/users/usecases/unlock-user.usecase"

export type UserUnlockConfirmAlertProps = {
  userId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  fullName: string
}

export function UserUnlockConfirmAlert({
  userId,
  open,
  onOpenChange,
  fullName,
}: UserUnlockConfirmAlertProps) {
  const unlockMutation = useUnlockUserMutation(userId)

  return (
    <ConfirmActionAlert
      open={open}
      onOpenChange={onOpenChange}
      title="Unlock account?"
      description={
        <>
          {fullName} was locked out after too many wrong passwords. Unlocking
          lets them sign in again straight away.
        </>
      }
      confirmLabel="Unlock"
      isPending={unlockMutation.isPending}
      onConfirm={() => {
        unlockMutation.mutate(undefined, {
          onSuccess: () => onOpenChange(false),
        })
      }}
    />
  )
}
