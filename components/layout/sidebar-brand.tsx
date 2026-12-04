"use client"

import Image from "next/image"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"

import { AtlasLogo, AtlasMark } from "@/components/brand/atlas-logo"
import { brandingImageSrc } from "@/features/authority-profile/lib/branding-image"
import { fetchPublicBranding } from "@/features/authority-profile/api/authority-profile-api"
import type { PublicBranding } from "@/features/authority-profile/types"
import { queryKeys } from "@/lib/query-keys"

export function publicBrandingQuery() {
  return {
    queryKey: queryKeys.masterData.resourceDetail("branding", "public"),
    queryFn: fetchPublicBranding,
    staleTime: 10 * 60 * 1000,
  }
}

/** The state's logo, or its initials in a white circle until a logo is uploaded. */
export function StateCrest({
  branding,
  size = 32,
}: {
  branding: PublicBranding | undefined
  size?: number
}) {
  const initials = (branding?.shortName ?? branding?.name ?? "")
    .replace(/[^A-Za-z]/g, "")
    .slice(0, 2)
    .toUpperCase()
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-white text-[10px] font-semibold text-primary"
      style={{ width: size, height: size }}
    >
      {branding?.logo ? (
        <Image
          src={brandingImageSrc(branding.logo.url)}
          alt=""
          width={size}
          height={size}
          unoptimized
          className="size-full object-contain"
        />
      ) : (
        initials
      )}
    </span>
  )
}

/** The top of the navy sidebar: the Atlas logo (On dark); collapsed to the icon rail, the mark. */
export function SidebarBrand() {
  return (
    <Link
      href="/dashboard"
      className="flex items-center rounded-md px-1 py-1 outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring"
    >
      <AtlasLogo
        tone="on-dark"
        height={30}
        className="group-data-[collapsible=icon]:hidden"
      />
      <AtlasMark
        tone="on-dark"
        size={28}
        className="hidden group-data-[collapsible=icon]:block"
      />
    </Link>
  )
}

/**
 * The foot of the navy sidebar: the state that runs this Atlas, its logo, name and short name.
 * It sits under Atlas, never in its place; the person signed in is at the top right.
 */
export function SidebarState() {
  const branding = useQuery(publicBrandingQuery())
  const name = branding.data?.name
  if (!name) return null
  return (
    <div
      title={name}
      className="flex items-center gap-2.5 rounded-lg bg-sidebar-accent p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0"
    >
      <StateCrest branding={branding.data} size={32} />
      <div className="flex min-w-0 flex-col text-[13px] leading-[18px] group-data-[collapsible=icon]:hidden">
        <span className="truncate font-semibold text-sidebar-accent-foreground">
          {name}
        </span>
        {branding.data?.shortName ? (
          <span className="truncate text-sidebar-foreground">
            {branding.data.shortName}
          </span>
        ) : null}
      </div>
    </div>
  )
}
