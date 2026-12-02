"use client"

import { type ReactNode, useEffect, useRef, useState } from "react"
import { usePathname, useRouter } from "next/navigation"

import { AtlasMarkLoader } from "@/components/brand/atlas-logo"
import {
  loaderElapsedMs,
  loaderRemainingMs,
} from "@/components/brand/loader-timing"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import { signInUrl } from "@/lib/sign-in-url"

export function AuthGuard({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user)
  const mustChangePassword = useAuthStore((state) => state.mustChangePassword)
  const hydrateFromSession = useAuthStore((state) => state.hydrateFromSession)
  const router = useRouter()
  const pathname = usePathname()
  const [isCheckingSession, setIsCheckingSession] = useState(true)
  const loaderRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let isMounted = true

    async function restoreSession() {
      try {
        const ok = await hydrateFromSession()

        if (!ok && isMounted) {
          router.replace(signInUrl(pathname))
        } else if (
          ok &&
          isMounted &&
          useAuthStore.getState().mustChangePassword
        ) {
          router.replace("/change-password")
        }
      } finally {
        // Let the mark finish drawing before the page replaces it.
        const wait = loaderRemainingMs(loaderElapsedMs(loaderRef.current))
        if (wait > 0) {
          await new Promise((resolve) => setTimeout(resolve, wait))
        }
        if (isMounted) {
          setIsCheckingSession(false)
        }
      }
    }

    void restoreSession()

    return () => {
      isMounted = false
    }
  }, [hydrateFromSession, pathname, router])

  if (isCheckingSession) {
    return (
      <div
        ref={loaderRef}
        className="flex min-h-svh flex-col items-center justify-center gap-4 text-sm text-muted-foreground"
      >
        <AtlasMarkLoader size={64} label="Restoring your session" />
        Restoring your session…
      </div>
    )
  }

  if (!user || mustChangePassword) {
    return null
  }

  return children
}
