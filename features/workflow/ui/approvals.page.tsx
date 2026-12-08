"use client"
import Link from "next/link"
import type { ColumnDef } from "@tanstack/react-table"
import { format } from "date-fns"
import { AlarmClockIcon } from "lucide-react"
import { useMemo } from "react"
import { DataTable } from "@/components/data-table/data-table"
import { PermissionDeniedFallback } from "@/components/layout/permission-denied-fallback"
import { PermissionGate } from "@/components/layout/permission-gate"
import { PageHeader } from "@/components/layout/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { openTaxpayerHref } from "@/features/taxpayers/lib/taxpayer-display"
import { fetchWorkflowInbox } from "@/features/workflow/api/workflow-api"
import type { InboxItem } from "@/features/workflow/types"
import { queryKeys } from "@/lib/query-keys"
import { cn } from "@/lib/utils"

export function inboxHref(item: InboxItem): string | null {
  if (item.entityType === "TAXPAYER") return openTaxpayerHref(item.entityId)
  // The opening-balance endpoints need the account too; this page finds it by the record's own id.
  if (item.entityType === "OPENING_BALANCE")
    return `/tax/opening-balances/${encodeURIComponent(item.entityId)}`
  if (item.entityType === "ASSESSMENT")
    return `/assessment/assessments/${encodeURIComponent(item.entityId)}`
  if (item.entityType === "OBJECTION")
    return `/assessment/objections/${encodeURIComponent(item.entityId)}`
  const match = item.entityReference.match(/^(.*) v(\d+)$/)
  const code = match?.[1] ?? item.entityReference
  const version = match?.[2] ?? ""
  if (item.entityType === "REVENUE_HEAD_RATE")
    return `/admin/revenue-heads?code=${encodeURIComponent(code)}&version=${version}&tab=rates`
  if (item.entityType === "STATUTORY_PARAMETER")
    return `/admin/parameters/${encodeURIComponent(code)}?version=${version}`
  if (item.entityType === "LEGAL_CITATION")
    return `/admin/legal-citations/${encodeURIComponent(code)}?version=${version}`
  return null
}
export function ApprovalsPage() {
  const columns = useMemo<ColumnDef<InboxItem>[]>(
    () => [
      { accessorKey: "workflowName", header: "Type" },
      {
        accessorKey: "entityReference",
        header: "Reference",
        cell: ({ row }) => (
          <span
            className={cn(
              "text-sm",
              row.original.entityType !== "TAXPAYER" && "font-mono"
            )}
          >
            {row.original.entityReference}
          </span>
        ),
      },
      { accessorKey: "makerName", header: "Maker" },
      {
        accessorKey: "submittedAt",
        header: "Submitted",
        cell: ({ row }) =>
          format(new Date(row.original.submittedAt), "d MMM yyyy, HH:mm"),
      },
      {
        accessorKey: "dueAt",
        header: "Due",
        cell: ({ row }) =>
          row.original.dueAt ? (
            <span
              className={
                row.original.overdue
                  ? "font-medium text-destructive"
                  : undefined
              }
            >
              {format(new Date(row.original.dueAt), "d MMM yyyy, HH:mm")}
            </span>
          ) : (
            "—"
          ),
      },
      {
        id: "open",
        header: "",
        cell: ({ row }) => {
          const href = inboxHref(row.original)
          return href ? (
            <Button asChild variant="outline" size="sm">
              <Link href={href}>Open</Link>
            </Button>
          ) : null
        },
      },
    ],
    []
  )
  return (
    <PermissionGate
      permission={PermissionCodes.workflowInbox}
      fallback={<PermissionDeniedFallback resourceLabel="approval inbox" />}
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Approvals awaiting me"
          description="Review proposals and registrations that need your action."
        />
        <DataTable
          columns={columns}
          queryKey={queryKeys.workflow.inbox()}
          queryFn={fetchWorkflowInbox}
          filters={[]}
          what="approvals"
          emptyMessage="No approvals are waiting for you."
          getRowHref={(item) => inboxHref(item) ?? undefined}
          renderCard={(item) => (
            <>
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium">{item.workflowName}</span>
                {item.overdue ? (
                  <Badge variant="destructive">
                    <AlarmClockIcon data-icon="inline-start" />
                    Overdue
                  </Badge>
                ) : null}
              </div>
              {/* A registration's reference is the person's name; others are codes. */}
              <span
                className={cn(
                  item.entityType !== "TAXPAYER" && "font-mono text-[13px]"
                )}
              >
                {item.entityReference}
              </span>
              <span className="text-muted-foreground">
                From {item.makerName} ·{" "}
                {format(new Date(item.submittedAt), "d MMM yyyy")}
                {item.dueAt
                  ? ` · due ${format(new Date(item.dueAt), "d MMM yyyy")}`
                  : ""}
              </span>
            </>
          )}
        />
      </div>
    </PermissionGate>
  )
}
