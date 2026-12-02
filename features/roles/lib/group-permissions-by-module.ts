import type { PermissionCatalogItem } from "@/features/roles/types"

/** Words that keep their capitals in a module's name. */
const KEEP_UPPER = new Set(["TCC", "ETDS", "PAYE", "WHT", "LGA"])

/**
 * A permission `module` key from the API in sentence case: `MASTER_DATA` → "Master data",
 * `ETDS` → "ETDS" (frontend audit M6).
 */
export function formatPermissionModuleLabel(moduleKey: string): string {
  const words = moduleKey.split("_").filter(Boolean)
  return words
    .map((w, i) => {
      if (KEEP_UPPER.has(w)) return w
      const lower = w.toLowerCase()
      return i === 0 ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower
    })
    .join(" ")
}

export function groupPermissionsByModule(
  items: PermissionCatalogItem[]
): Map<string, PermissionCatalogItem[]> {
  const map = new Map<string, PermissionCatalogItem[]>()

  for (const p of items) {
    const key = p.module || "OTHER"
    const bucket = map.get(key)

    if (bucket) {
      bucket.push(p)
    } else {
      map.set(key, [p])
    }
  }

  for (const bucket of map.values()) {
    bucket.sort((a, b) => a.name.localeCompare(b.name))
  }

  return map
}

export function sortedModuleKeys(map: Map<string, PermissionCatalogItem[]>) {
  return [...map.keys()].sort((a, b) => a.localeCompare(b))
}
