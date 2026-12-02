"use client"

import { useQuery } from "@tanstack/react-query"

import { loadLanguages } from "@/features/authentication/lib/auth-errors"
import { languageLabel } from "@/lib/language-label"
import { queryKeys } from "@/lib/query-keys"

/** A language code shown as the language's name. */
export function LanguageName({ code }: { code: string | null | undefined }) {
  const { data } = useQuery({
    queryKey: queryKeys.languages.all,
    queryFn: loadLanguages,
    staleTime: 5 * 60 * 1000,
  })
  return <>{languageLabel(code, data?.languages)}</>
}
