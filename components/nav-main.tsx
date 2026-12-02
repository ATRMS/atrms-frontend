"use client"

import type { ReactNode } from "react"
import Link from "next/link"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"
import { ChevronRightIcon } from "lucide-react"

type NavMainItem = {
  title: string
  url: string
  icon?: ReactNode
  isActive?: boolean
  badge?: number
  items?: {
    title: string
    url: string
    icon?: ReactNode
    isActive?: boolean
  }[]
}

/** The top items (Dashboard, Approvals, Taxpayers, Reports), then the administration groups. */
export function NavMain({ items }: { items: NavMainItem[] }) {
  const top = items.filter((item) => !item.items?.length)
  const groups = items.filter((item) => item.items?.length)
  return (
    <>
      <SidebarGroup>
        <SidebarGroupLabel className="sr-only">Main</SidebarGroupLabel>
        <NavItems items={top} />
      </SidebarGroup>
      {groups.length ? (
        <SidebarGroup>
          <SidebarGroupLabel>Administration</SidebarGroupLabel>
          <NavItems items={groups} />
        </SidebarGroup>
      ) : null}
    </>
  )
}

function NavItems({ items }: { items: NavMainItem[] }) {
  return (
    <SidebarMenu>
      {items.map((item) => {
        if (!item.items?.length) {
          return (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton
                asChild
                isActive={item.isActive}
                tooltip={item.title}
              >
                <Link href={item.url}>
                  {item.icon}
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
              {item.badge ? (
                <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>
              ) : null}
            </SidebarMenuItem>
          )
        }

        return (
          <Collapsible
            key={item.title}
            asChild
            defaultOpen={item.isActive}
            className="group/collapsible"
          >
            <SidebarMenuItem>
              <CollapsibleTrigger asChild>
                <SidebarMenuButton
                  isActive={item.isActive}
                  tooltip={item.title}
                >
                  {item.icon}
                  <span>{item.title}</span>
                  <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                </SidebarMenuButton>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarMenuSub>
                  {item.items.map((subItem) => (
                    <SidebarMenuSubItem key={subItem.title}>
                      <SidebarMenuSubButton asChild isActive={subItem.isActive}>
                        <Link href={subItem.url}>
                          {subItem.icon}
                          <span>{subItem.title}</span>
                        </Link>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  ))}
                </SidebarMenuSub>
              </CollapsibleContent>
            </SidebarMenuItem>
          </Collapsible>
        )
      })}
    </SidebarMenu>
  )
}
