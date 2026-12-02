import type { Language } from "@/features/authentication/types"

/** "English", or "Yorùbá (Yoruba)" when the language's own name differs; the code if it's unknown. */
export function languageLabel(
  code: string | null | undefined,
  languages: Language[] | undefined
): string {
  if (!code) return "—"
  const found = languages?.find((l) => l.code === code)
  if (!found) return code
  return found.nativeName && found.nativeName !== found.name
    ? `${found.nativeName} (${found.name})`
    : found.name
}
