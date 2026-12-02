"use client"

import { ActiveBadge } from "@/components/shared/active-badge"

export function ProfessionStatusBadge({ isActive }: { isActive: boolean }) {
  return <ActiveBadge active={isActive} />
}
