"use client"

import type { ReactNode } from "react"

import { Employees } from "@/features/taxpayers/ui/employees"
import { ParticularsHistory } from "@/features/taxpayers/ui/particulars-history"
import { StatusHistory } from "@/features/taxpayers/ui/status-history"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

/**
 * The particulars of a taxpayer detail page and, once it is approved, its Particulars history
 * (TASK-F811) and Status history (TASK-F810), and for an employer (`employerTaxId`, a company or
 * State Agency) its Employees (TASK-F812). A registration not yet approved has none of them.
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
  // The particulars sit on a white card; the histories bring their own tables.
  const panel = (
    <div className="rounded-xl border bg-card p-4 md:p-6">{children}</div>
  )
  if (!approved) return <div className="mt-8">{panel}</div>
  return (
    <Tabs defaultValue="particulars" className="mt-8 gap-4">
      <div className="overflow-x-auto border-b">
        <TabsList variant="line">
          <TabsTrigger value="particulars">Particulars</TabsTrigger>
          <TabsTrigger value="history">Particulars history</TabsTrigger>
          <TabsTrigger value="status">Status history</TabsTrigger>
          {employerTaxId ? (
            <TabsTrigger value="employees">Employees</TabsTrigger>
          ) : null}
        </TabsList>
      </div>
      <TabsContent value="particulars">{panel}</TabsContent>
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
