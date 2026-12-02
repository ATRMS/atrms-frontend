"use client"

import { ActiveBadge } from "@/components/shared/active-badge"

export function BankAccountStatusBadge({ isActive }: { isActive: boolean }) {
  return <ActiveBadge active={isActive} />
}
