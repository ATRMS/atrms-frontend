"use client"

import { Fragment } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { AtlasMark } from "@/components/brand/atlas-logo"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { UserMenu } from "@/components/layout/user-menu"
import { TopbarTaxIdLookupGate } from "@/features/taxpayers/ui/topbar-tax-id-lookup"
import { breadcrumbsFor } from "@/lib/breadcrumbs"

export function Topbar() {
  const pathname = usePathname()
  const breadcrumbs = breadcrumbsFor(pathname)

  return (
    // White with a line under it on a PC; on a phone it is part of the navy frame.
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b bg-card transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 max-md:border-transparent max-md:bg-sidebar max-md:text-sidebar-accent-foreground">
      <div className="flex min-w-0 flex-1 items-center gap-2 pl-4">
        <SidebarTrigger className="-ml-1 max-md:hover:bg-sidebar-accent max-md:hover:text-sidebar-accent-foreground" />
        <AtlasMark tone="on-dark" size={26} className="md:hidden" />
        <Separator
          orientation="vertical"
          className="mr-2 max-md:hidden data-vertical:h-4 data-vertical:self-auto"
        />
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap">
            {breadcrumbs.map((breadcrumb, index) => {
              const isLast = index === breadcrumbs.length - 1

              return (
                <Fragment key={breadcrumb.href}>
                  {/* On a phone only the current page shows, so the crumb can't push into the search. */}
                  <BreadcrumbItem
                    className={isLast ? "min-w-0" : "hidden md:inline-flex"}
                  >
                    {isLast ? (
                      <BreadcrumbPage className="block truncate max-md:font-semibold max-md:text-sidebar-accent-foreground">
                        {breadcrumb.label}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink asChild>
                        <Link href={breadcrumb.href}>{breadcrumb.label}</Link>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                  {!isLast ? (
                    <BreadcrumbSeparator className="hidden md:block" />
                  ) : null}
                </Fragment>
              )
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      <div className="flex min-w-0 flex-[1.4] items-center justify-end gap-3 px-2 max-md:flex-1 sm:px-3">
        <TopbarTaxIdLookupGate />
      </div>
      <div className="flex items-center gap-2 px-4">
        <UserMenu />
      </div>
    </header>
  )
}
