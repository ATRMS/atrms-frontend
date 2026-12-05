"use client"

import * as React from "react"
import type { LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export type DataTableRowActionItem = {
  id: string
  label: string
  icon: LucideIcon
  onSelect?: () => void
  disabled?: boolean
  /** Why the action is disabled, or what it does; shown on hover and read by screen readers. */
  hint?: string
  variant?: "default" | "destructive"
}

export type DataTableRowActionGroup = {
  /** Stable key for list reconciliation; defaults to index. */
  id?: string
  items: readonly DataTableRowActionItem[]
}

export type DataTableRowActionsProps = {
  /** Names the row for screen readers (e.g. user email or row title). */
  subjectLabel: string
  /** Kept for callers; the buttons are labelled by `subjectLabel`. */
  menuTitle?: string
  groups: readonly DataTableRowActionGroup[]
  triggerClassName?: string
  contentClassName?: string
}

/**
 * A row's actions as buttons on the row (demo feedback, 4 Dec 2026), in the order of their groups.
 * A destructive action is tinted red. A disabled one keeps its place and says why on hover.
 */
export function DataTableRowActions({
  subjectLabel,
  groups,
  triggerClassName,
  contentClassName,
}: DataTableRowActionsProps) {
  const items = groups.flatMap((g) => g.items)
  if (items.length === 0) return null

  return (
    <div
      role="group"
      aria-label={`Actions for ${subjectLabel}`}
      className={cn(
        "flex flex-wrap items-center justify-end gap-1",
        contentClassName
      )}
    >
      {items.map((item) => (
        <RowActionButton
          key={item.id}
          item={item}
          subjectLabel={subjectLabel}
          className={triggerClassName}
        />
      ))}
    </div>
  )
}

function RowActionButton({
  item,
  subjectLabel,
  className,
}: {
  item: DataTableRowActionItem
  subjectLabel: string
  className?: string
}) {
  const Icon = item.icon
  const button = (
    <Button
      type="button"
      size="sm"
      variant={item.variant === "destructive" ? "destructive" : "ghost"}
      disabled={item.disabled}
      aria-label={`${item.label} ${subjectLabel}`}
      aria-description={item.hint}
      onClick={(event) => {
        event.stopPropagation()
        item.onSelect?.()
      }}
      className={cn(
        item.variant === "destructive" ? undefined : "text-muted-foreground",
        className
      )}
    >
      <Icon data-icon="inline-start" />
      {item.label}
    </Button>
  )
  if (!item.hint) return button
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* A disabled button gets no pointer events, so the tooltip hangs on a wrapper. */}
        <span tabIndex={item.disabled ? 0 : undefined}>{button}</span>
      </TooltipTrigger>
      <TooltipContent>{item.hint}</TooltipContent>
    </Tooltip>
  )
}
