"use client"

import { ActiveBadge } from "@/components/shared/active-badge"

export function TaxOfficeStatusBadge({ isActive }: { isActive: boolean }) {
  return <ActiveBadge active={isActive} />
}
