import type { MeRole } from "@/features/authentication/types"

type Office = { id: string; name: string; regionId: string }

/**
 * The tax offices an officer can register a taxpayer for: every office for a state-wide role,
 * otherwise the offices their roles name and the offices in the regions their roles name. A
 * record's current office stays in the list so an edit never loses it. Sorted by name.
 *
 * The backend still checks each save; this only keeps the form from offering an office that would
 * be refused.
 */
export function officesInScope<T extends Office>(
  offices: T[],
  roles: MeRole[] | undefined,
  currentOfficeId?: string
): T[] {
  const scoped =
    !roles || roles.length === 0 || roles.some((r) => r.scopeType === "STATE")
      ? offices
      : offices.filter(
          (o) =>
            o.id === currentOfficeId ||
            roles.some(
              (r) =>
                (r.scopeType === "OFFICE" && r.scopeId === o.id) ||
                (r.scopeType === "REGION" && r.scopeId === o.regionId)
            )
        )
  return [...scoped].sort((a, b) => a.name.localeCompare(b.name))
}
