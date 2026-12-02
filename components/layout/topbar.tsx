"use client"

import { Fragment } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { KeyRoundIcon, LogOutIcon } from "lucide-react"

import { AtlasMark } from "@/components/brand/atlas-logo"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import { TopbarTaxIdLookupGate } from "@/features/taxpayers/ui/topbar-tax-id-lookup"
import { breadcrumbsFor } from "@/lib/breadcrumbs"

export function Topbar() {
  const pathname = usePathname()
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const breadcrumbs = breadcrumbsFor(pathname)
  const userName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email
    : "ATRMS Admin"
  const userEmail = user?.email ?? "admin@atrms.local"
  const initials = userName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  async function onLogout() {
    await logout()
    router.replace("/login")
  }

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
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center rounded-lg outline-hidden transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Avatar className="size-8 rounded-lg">
                <AvatarImage src="" alt={userName} />
                <AvatarFallback className="rounded-lg">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="sr-only">Open user menu</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-56 rounded-lg">
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="size-8 rounded-lg">
                  <AvatarImage src="" alt={userName} />
                  <AvatarFallback className="rounded-lg">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{userName}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {userEmail}
                  </span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link href="/change-password">
                  <KeyRoundIcon />
                  Change password
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onLogout}>
              <LogOutIcon />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
