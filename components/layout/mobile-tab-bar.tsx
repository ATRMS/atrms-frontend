"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import {
  CheckCheckIcon,
  ContactIcon,
  LayoutDashboardIcon,
  MenuIcon,
  type LucideIcon,
} from "lucide-react"

import { useSidebar } from "@/components/ui/sidebar"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import { fetchWorkflowInbox } from "@/features/workflow/api/workflow-api"
import { queryKeys } from "@/lib/query-keys"
import { cn } from "@/lib/utils"

type Tab = { title: string; url: string; icon: LucideIcon; permission?: string }

const TABS: Tab[] = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboardIcon },
  {
    title: "Approvals",
    url: "/approvals",
    icon: CheckCheckIcon,
    permission: PermissionCodes.workflowInbox,
  },
  {
    title: "Taxpayers",
    url: "/admin/taxpayers",
    icon: ContactIcon,
    permission: PermissionCodes.taxpayerRead,
  },
]

const tabClass =
  "relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground outline-hidden focus-visible:ring-2 focus-visible:ring-ring"

/**
 * The bottom tabs on a phone (under 768 px): the three places an officer goes most, and Menu for
 * everything else (it opens the sidebar). The current tab is navy with a teal line above it.
 */
export function MobileTabBar() {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const inbox = useQuery({
    queryKey: [...queryKeys.workflow.inbox(), "badge"],
    queryFn: () => fetchWorkflowInbox({ page: 0, size: 1 }),
    enabled: hasPermission(PermissionCodes.workflowInbox),
    refetchInterval: 60_000,
  })
  const tabs = TABS.filter((t) => !t.permission || hasPermission(t.permission))
  const waiting = inbox.data?.meta.total ?? 0

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      style={{
        gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))`,
      }}
    >
      {tabs.map((tab) => {
        const current =
          pathname === tab.url || pathname.startsWith(`${tab.url}/`)
        return (
          <Link
            key={tab.url}
            href={tab.url}
            aria-current={current ? "page" : undefined}
            className={cn(
              tabClass,
              current && "text-primary shadow-[inset_0_3px_0_var(--teal)]"
            )}
          >
            <tab.icon aria-hidden className="size-5" />
            {tab.title}
            {tab.url === "/approvals" && waiting > 0 ? (
              <span className="absolute top-1.5 left-[calc(50%+6px)] min-w-4 rounded-full bg-primary px-1 text-[11px] leading-4 text-primary-foreground">
                {waiting}
              </span>
            ) : null}
          </Link>
        )
      })}
      <button
        type="button"
        className={tabClass}
        onClick={() => setOpenMobile(true)}
      >
        <MenuIcon aria-hidden className="size-5" />
        Menu
      </button>
    </nav>
  )
}
