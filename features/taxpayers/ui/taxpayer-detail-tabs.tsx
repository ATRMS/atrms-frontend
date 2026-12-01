"use client"

import type { ReactNode } from "react"

import { ParticularsHistory } from "@/features/taxpayers/ui/particulars-history"
import { StatusHistory } from "@/features/taxpayers/ui/status-history"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

/**
 * The particulars of a taxpayer detail page and, once it is approved, its Particulars history
 * (TASK-F811) and Status history (TASK-F810). A registration not yet approved has neither.
 */
export function TaxpayerDetailTabs({
  taxpayerId,
  approved,
  children,
}: {
  taxpayerId: string
  approved: boolean
  children: ReactNode
}) {
  if (!approved) return <div className="mt-8">{children}</div>
  return (
    <Tabs defaultValue="particulars" className="mt-8 gap-4">
      <div className="overflow-x-auto">
        <TabsList>
          <TabsTrigger value="particulars">Particulars</TabsTrigger>
          <TabsTrigger value="history">Particulars history</TabsTrigger>
          <TabsTrigger value="status">Status history</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="particulars">{children}</TabsContent>
      <TabsContent value="history">
        <ParticularsHistory taxpayerId={taxpayerId} />
      </TabsContent>
      <TabsContent value="status">
        <StatusHistory taxpayerId={taxpayerId} />
      </TabsContent>
    </Tabs>
  )
}
