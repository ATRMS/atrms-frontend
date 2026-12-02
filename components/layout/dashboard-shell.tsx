"use client"

import { useEffect, type ReactNode } from "react"

import { AppSidebar } from "@/components/app-sidebar"
import { AuthGuard } from "@/components/layout/auth-guard"
import { MobileTabBar } from "@/components/layout/mobile-tab-bar"
import { Topbar } from "@/components/layout/topbar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { useUiStore } from "@/store/uiStore"

export function DashboardShell({ children }: { children: ReactNode }) {
  const isSidebarOpen = useUiStore((state) => state.isSidebarOpen)
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen)

  // A tablet (768 to 1023 px) starts with the sidebar as an icon rail; a PC keeps the person's choice.
  useEffect(() => {
    const tablet = window.matchMedia(
      "(min-width: 768px) and (max-width: 1023px)"
    )
    const apply = () => {
      if (tablet.matches) setSidebarOpen(false)
    }
    apply()
    tablet.addEventListener("change", apply)
    return () => tablet.removeEventListener("change", apply)
  }, [setSidebarOpen])

  return (
    <AuthGuard>
      <SidebarProvider open={isSidebarOpen} onOpenChange={setSidebarOpen}>
        <AppSidebar />
        <SidebarInset>
          <Topbar />
          {/* Gutter 16 / 24 / 32 px for phone, tablet and PC; content stops at 1280 px. On a phone the
              bottom padding clears the tab bar. */}
          <div className="@container/main mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 p-4 pb-24 md:p-6 lg:p-8">
            {children}
          </div>
        </SidebarInset>
        <MobileTabBar />
      </SidebarProvider>
    </AuthGuard>
  )
}
