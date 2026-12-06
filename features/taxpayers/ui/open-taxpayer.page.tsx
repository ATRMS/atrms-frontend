"use client"

import { useQuery } from "@tanstack/react-query"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect } from "react"

import {
  fetchTaxpayerByTaxId,
  fetchTaxpayerSummary,
} from "@/features/taxpayers/api/taxpayers-api"
import { taxpayerHref } from "@/features/taxpayers/lib/taxpayer-display"
import { Skeleton } from "@/components/ui/skeleton"
import { normaliseError } from "@/lib/api/client"
import { queryKeys } from "@/lib/query-keys"

/**
 * Reads the taxpayer's summary and replaces itself with the category's detail page, passing the
 * query string on, so `/admin/taxpayers/open/{id}?tab=tax-account` opens the Tax Account tab.
 */
export function OpenTaxpayerPage({ id }: { id: string }) {
  const router = useRouter()
  const search = useSearchParams().toString()
  const { data, error, isError } = useQuery({
    queryKey: queryKeys.taxpayers.summary(id),
    queryFn: () => fetchTaxpayerSummary(id),
    retry: false,
  })

  useEffect(() => {
    if (data)
      router.replace(`${taxpayerHref(data)}${search ? `?${search}` : ""}`)
  }, [data, router, search])

  if (isError) {
    const err = normaliseError(error)
    return (
      <p className="text-sm text-muted-foreground">
        {err.status === 404 ? "This taxpayer was not found." : err.message}
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}

/** Looks the Tax ID up and replaces itself with the taxpayer's detail page (TASK-F812). */
export function OpenTaxpayerByTaxIdPage({ taxId }: { taxId: string }) {
  const router = useRouter()
  const { data, error, isError } = useQuery({
    queryKey: queryKeys.taxpayers.lookup(taxId),
    queryFn: () => fetchTaxpayerByTaxId(taxId),
    retry: false,
  })

  useEffect(() => {
    if (data) router.replace(taxpayerHref(data))
  }, [data, router])

  if (isError || data === null) {
    return (
      <p className="text-sm text-muted-foreground">
        {isError
          ? normaliseError(error).message
          : `No taxpayer has the Tax ID ${taxId}.`}
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}
