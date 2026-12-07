"use client"

import { AsyncCommandSelect } from "@/components/shared/async-command-select"
import { fetchTaxpayers } from "@/features/taxpayers/api/taxpayers-api"

/** Approved individuals in the user's offices, found by name or Tax ID (TASK-F1002, F1005). */
async function loadIndividuals(search: string) {
  const page = await fetchTaxpayers({
    page: 0,
    size: 20,
    category: "INDIVIDUAL",
    search: search || undefined,
  })
  return page.data.map((t) => ({
    value: t.id,
    label: t.taxId ? `${t.displayName} · ${t.taxId}` : t.displayName,
  }))
}

export function TaxpayerPicker({
  id,
  value,
  onValueChange,
  displayLabel,
  invalid,
  disabled,
}: {
  id?: string
  value: string
  onValueChange: (value: string) => void
  displayLabel?: string
  invalid?: boolean
  disabled?: boolean
}) {
  return (
    <AsyncCommandSelect
      id={id}
      value={value}
      onValueChange={onValueChange}
      placeholder="Search by name or Tax ID…"
      queryKeyPrefix={["taxpayers", "individual-picker"]}
      loadOptions={loadIndividuals}
      displayLabel={displayLabel}
      aria-invalid={invalid}
      disabled={disabled}
      emptyText="No approved individual matches."
    />
  )
}
