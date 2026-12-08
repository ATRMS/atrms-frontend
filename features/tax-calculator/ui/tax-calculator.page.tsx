"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { PageHeader } from "@/components/layout/page-header"
import { PermissionDeniedFallback } from "@/components/layout/permission-denied-fallback"
import { PermissionGate } from "@/components/layout/permission-gate"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { BenefitTab } from "@/features/tax-calculator/ui/benefit-tab"
import { DueDatesTab } from "@/features/tax-calculator/ui/due-dates-tab"
import { IndividualTab } from "@/features/tax-calculator/ui/individual-tab"
import { PayeTab } from "@/features/tax-calculator/ui/paye-tab"
import { PenaltyTab } from "@/features/tax-calculator/ui/penalty-tab"

export const CALCULATOR_TABS = [
  { value: "individual", label: "Individual" },
  { value: "paye", label: "PAYE" },
  { value: "bik", label: "Benefit in kind" },
  { value: "penalty", label: "Penalty" },
  { value: "due-dates", label: "Due dates" },
] as const

export type CalculatorTab = (typeof CALCULATOR_TABS)[number]["value"]

/** `?tab=paye` opens the PAYE tab; anything else opens Individual. */
export function tabFromQuery(value: string | null): CalculatorTab {
  return CALCULATOR_TABS.some((t) => t.value === value)
    ? (value as CalculatorTab)
    : "individual"
}

/**
 * The tax calculator (TASK-F901 to F904), behind `tax:calculate`. Each tab keeps its own form and
 * answer while the officer moves between them; nothing is saved.
 */
export function TaxCalculatorPage() {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const tab = tabFromQuery(params.get("tab"))

  const select = (next: string) => {
    const query = new URLSearchParams(params.toString())
    query.set("tab", next)
    router.replace(`${pathname}?${query.toString()}`, { scroll: false })
  }

  return (
    <PermissionGate
      permission={PermissionCodes.taxCalculate}
      fallback={<PermissionDeniedFallback resourceLabel="the tax calculator" />}
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Tax calculator"
          description="Work a tax out the way PRD Appendix A lays it out, step by step. Nothing is saved."
        />
        <Tabs value={tab} onValueChange={select} className="gap-6">
          <div className="overflow-x-auto border-b">
            <TabsList variant="line">
              {CALCULATOR_TABS.map((t) => (
                <TabsTrigger key={t.value} value={t.value}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {/* forceMount keeps each tab's form and answer while the officer looks at another. */}
          <TabsContent
            value="individual"
            forceMount
            hidden={tab !== "individual"}
          >
            <IndividualTab />
          </TabsContent>
          <TabsContent value="paye" forceMount hidden={tab !== "paye"}>
            <PayeTab />
          </TabsContent>
          <TabsContent value="bik" forceMount hidden={tab !== "bik"}>
            <BenefitTab />
          </TabsContent>
          <TabsContent value="penalty" forceMount hidden={tab !== "penalty"}>
            <PenaltyTab />
          </TabsContent>
          <TabsContent value="due-dates">
            <DueDatesTab />
          </TabsContent>
        </Tabs>
      </div>
    </PermissionGate>
  )
}
