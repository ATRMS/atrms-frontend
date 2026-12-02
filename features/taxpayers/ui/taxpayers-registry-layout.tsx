"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

const TABS = [
  {
    value: "all",
    href: "/admin/taxpayers",
    label: "All taxpayers",
    isActive: (pathname: string) =>
      pathname === "/admin/taxpayers" || pathname === "/admin/taxpayers/",
  },
  {
    value: "individuals",
    href: "/admin/taxpayers/individuals",
    label: "Individuals",
    isActive: (pathname: string) =>
      pathname === "/admin/taxpayers/individuals" ||
      pathname.startsWith("/admin/taxpayers/individuals/"),
  },
  {
    value: "corporates",
    href: "/admin/taxpayers/corporates",
    label: "Corporates",
    isActive: (pathname: string) =>
      pathname === "/admin/taxpayers/corporates" ||
      pathname.startsWith("/admin/taxpayers/corporates/"),
  },
  {
    value: "state-agencies",
    href: "/admin/taxpayers/state-agencies",
    label: "State Agencies",
    isActive: (pathname: string) =>
      pathname === "/admin/taxpayers/state-agencies" ||
      pathname.startsWith("/admin/taxpayers/state-agencies/"),
  },
  {
    value: "registrations",
    href: "/admin/taxpayers/registrations",
    label: "Registrations",
    isActive: (pathname: string) =>
      pathname === "/admin/taxpayers/registrations",
  },
] as const

export function TaxpayersRegistryLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const activeTab =
    TABS.find((tab) => tab.isActive(pathname))?.value ?? TABS[0].value

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* The tabs scroll sideways on a phone rather than widening the page. */}
      <Tabs
        value={activeTab}
        aria-label="Taxpayer registry sections"
        className="min-w-0 overflow-x-auto border-b"
      >
        <TabsList variant="line" className="w-max">
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} asChild>
              <Link href={tab.href}>{tab.label}</Link>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {children}
    </div>
  )
}
