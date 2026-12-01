import { fetchTaxpayers } from "@/features/taxpayers/api/taxpayers-api"
import type { AsyncCommandSelectOption } from "@/components/shared/async-command-select"

/** Value of the "no employer" option: an empty `employerTaxId` removes the employer. */
export const NO_EMPLOYER = ""

/**
 * Employers an individual can newly choose: approved, active Corporate and State Agency
 * taxpayers (TASK-F812). The list takes one category, so both are searched and merged. The
 * option value is the Tax ID.
 */
export async function loadEmployerOptions(
  search: string
): Promise<AsyncCommandSelectOption[]> {
  const text = search.trim() || undefined
  const [corporates, agencies] = await Promise.all(
    (["CORPORATE", "STATE_AGENCY"] as const).map((category) =>
      fetchTaxpayers({
        page: 0,
        size: 10,
        search: text,
        category,
        status: "ACTIVE",
      })
    )
  )
  return [...corporates.data, ...agencies.data]
    .filter((t) => t.taxId)
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
    .map((t) => ({
      value: t.taxId as string,
      label: `${t.displayName} — ${t.taxId}`,
    }))
}

export function employerLabel(
  employer: { taxId: string; name: string } | null | undefined
): string | undefined {
  return employer ? `${employer.name} — ${employer.taxId}` : undefined
}
