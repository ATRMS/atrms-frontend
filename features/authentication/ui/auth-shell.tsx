import type { ReactNode } from "react"

import { AtlasLogo, AtlasMark } from "@/components/brand/atlas-logo"
import { StateCrest } from "@/components/layout/sidebar-brand"
import { Separator } from "@/components/ui/separator"
import type { PublicBranding } from "@/features/authority-profile/types"
import { PreLoginLanguageSelect } from "@/features/authentication/ui/pre-login-language-select"

function StateLine({
  branding,
  size,
}: {
  branding: PublicBranding | null
  size: number
}) {
  if (!branding?.name) return null
  return (
    <div className="flex items-center gap-3">
      <StateCrest branding={branding} size={size} />
      <div className="flex min-w-0 flex-col leading-snug">
        <span className="truncate font-semibold text-sidebar-accent-foreground">
          {branding.name}
        </span>
        {branding.shortName ? (
          <span className="truncate text-sm text-sidebar-foreground">
            {branding.shortName}
          </span>
        ) : null}
      </div>
    </div>
  )
}

/**
 * The frame of every signed-out screen (the "Signing in" mockups). On a PC: a navy panel with the
 * Atlas logo and the state that runs it, the form on white beside it. On a phone or tablet: a navy
 * header over the form. The state's logo sits beside Atlas's, never in its place.
 */
export function AuthShell({
  branding,
  children,
}: {
  branding: PublicBranding | null
  children: ReactNode
}) {
  return (
    <div className="grid min-h-svh bg-card lg:grid-cols-[minmax(420px,560px)_minmax(0,1fr)]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-14 text-sidebar-accent-foreground lg:flex lg:flex-col lg:justify-between">
        <AtlasMark
          tone="on-dark"
          size={520}
          decorative
          className="pointer-events-none absolute -right-36 -bottom-36 opacity-[0.07]"
        />
        <AtlasLogo tone="on-dark" height={40} className="relative" />
        <div className="relative flex max-w-md flex-col gap-5">
          <span className="text-sm font-medium tracking-[0.08em] text-sidebar-primary uppercase">
            Revenue management
          </span>
          <p className="text-[28px] leading-[38px] font-medium">
            Register taxpayers, approve changes, assess and collect, in one
            place.
          </p>
          {branding?.name ? (
            <>
              <Separator className="bg-sidebar-border" />
              <StateLine branding={branding} size={44} />
            </>
          ) : null}
        </div>
        <span className="relative text-[13px] text-sidebar-foreground">
          {branding?.name ? `Atlas RMS for ${branding.name}` : "Atlas RMS"}
        </span>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="flex flex-col gap-4 bg-sidebar px-5 pt-5 pb-6 lg:hidden">
          <AtlasLogo tone="on-dark" height={28} />
          <StateLine branding={branding} size={36} />
        </header>
        <main className="flex flex-1 flex-col px-5 py-6 sm:px-10 lg:px-14 lg:py-8">
          <div className="flex justify-end">
            <PreLoginLanguageSelect />
          </div>
          <div className="flex flex-1 items-start justify-center pt-6 lg:items-center lg:pt-0">
            <div className="flex w-full max-w-[400px] flex-col gap-6">
              {children}
            </div>
          </div>
          <p className="pt-6 text-center text-[13px] text-muted-foreground">
            Trouble signing in? Ask your office&apos;s administrator.
          </p>
        </main>
      </div>
    </div>
  )
}

/** The heading of a signed-out screen: 32 px on a PC, 28 on a phone. */
export function AuthHeading({
  title,
  description,
}: {
  title: string
  description?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-[28px] leading-9 font-semibold tracking-tight lg:text-[32px] lg:leading-10">
        {title}
      </h1>
      {description ? (
        <p className="text-base text-muted-foreground">{description}</p>
      ) : null}
    </div>
  )
}
