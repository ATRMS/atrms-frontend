"use client"

import { useQuery } from "@tanstack/react-query"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import type { ReactNode } from "react"

import { queryKeys } from "@/lib/query-keys"
import { fetchTaxAccount } from "@/features/taxpayers/api/taxpayers-api"
import { TaxAccountTab } from "@/features/tax-accounts/ui/tax-account-tab"
import { Employees } from "@/features/taxpayers/ui/employees"
import { ParticularsHistory } from "@/features/taxpayers/ui/particulars-history"
import { StatusHistory } from "@/features/taxpayers/ui/status-history"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export const DETAIL_TABS = [
  "particulars",
  "tax-account",
  "history",
  "status",
  "employees",
] as const
export type DetailTab = (typeof DETAIL_TABS)[number]

/** `?tab=tax-account` opens that tab (F908 and F910 link to it); anything else opens Particulars. */
export function detailTabFrom(value: string | null): DetailTab {
  return DETAIL_TABS.includes(value as DetailTab)
    ? (value as DetailTab)
    : "particulars"
}

/**
 * The particulars of a taxpayer detail page and, once it is approved, its Tax Account (TASK-F905,
 * for users who can read it in the taxpayer's office), Particulars history (TASK-F811) and Status
 * history (TASK-F810), and for an employer (`employerTaxId`, a company or State Agency) its
 * Employees (TASK-F812). A registration not yet approved has none of them. The open tab is kept in
 * the address as `?tab=`.
 */
export function TaxpayerDetailTabs({
  taxpayerId,
  approved,
  employerTaxId,
  children,
}: {
  taxpayerId: string
  approved: boolean
  employerTaxId?: string | null
  children: ReactNode
}) {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  // Shared with the header; `balances` is null without tax-account:read in the taxpayer's office.
  const { data: account } = useQuery({
    queryKey: queryKeys.taxpayers.taxAccount(taxpayerId),
    queryFn: () => fetchTaxAccount(taxpayerId),
    enabled: approved,
  })
  const showAccount = Boolean(account?.balances)
  const requested = detailTabFrom(params.get("tab"))
  const tab =
    (requested === "tax-account" && !showAccount) ||
    (requested === "employees" && !employerTaxId)
      ? "particulars"
      : requested
  const select = (next: string) => {
    const query = new URLSearchParams(params.toString())
    if (next === "particulars") query.delete("tab")
    else query.set("tab", next)
    const search = query.toString()
    router.replace(search ? `${pathname}?${search}` : pathname, {
      scroll: false,
    })
  }
  // The particulars sit on a white card; the histories bring their own tables.
  const panel = (
    <div className="rounded-xl border bg-card p-4 md:p-6">{children}</div>
  )
  if (!approved) return <div className="mt-8">{panel}</div>
  return (
    <Tabs value={tab} onValueChange={select} className="mt-8 gap-4">
      <div className="overflow-x-auto border-b">
        <TabsList variant="line">
          <TabsTrigger value="particulars">Particulars</TabsTrigger>
          {showAccount ? (
            <TabsTrigger value="tax-account">Tax Account</TabsTrigger>
          ) : null}
          <TabsTrigger value="history">Particulars history</TabsTrigger>
          <TabsTrigger value="status">Status history</TabsTrigger>
          {employerTaxId ? (
            <TabsTrigger value="employees">Employees</TabsTrigger>
          ) : null}
        </TabsList>
      </div>
      <TabsContent value="particulars">{panel}</TabsContent>
      {showAccount ? (
        <TabsContent value="tax-account">
          <TaxAccountTab taxpayerId={taxpayerId} />
        </TabsContent>
      ) : null}
      <TabsContent value="history">
        <ParticularsHistory taxpayerId={taxpayerId} />
      </TabsContent>
      <TabsContent value="status">
        <StatusHistory taxpayerId={taxpayerId} />
      </TabsContent>
      {employerTaxId ? (
        <TabsContent value="employees">
          <Employees employerTaxId={employerTaxId} />
        </TabsContent>
      ) : null}
    </Tabs>
  )
}
