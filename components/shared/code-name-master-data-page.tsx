"use client"

import { ActiveBadge } from "@/components/shared/active-badge"
import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { ColumnDef } from "@tanstack/react-table"
import { PencilIcon, PowerIcon, Trash2Icon } from "lucide-react"
import { useCallback, useMemo, useState, type ReactNode } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import {
  DataTable,
  type DataTableFilterConfig,
} from "@/components/data-table/data-table"
import { DataTableRowActions } from "@/components/data-table/data-table-row-actions"
import { PermissionDeniedFallback } from "@/components/layout/permission-denied-fallback"
import { PermissionGate } from "@/components/layout/permission-gate"
import { PageHeader } from "@/components/layout/page-header"
import { DeleteRecordDialog } from "@/components/shared/delete-record-dialog"
import { FormField } from "@/components/shared/form-field"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { PermissionCodes } from "@/features/authentication/lib/permission-codes"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import { normaliseError } from "@/lib/api/client"
import {
  fetchMasterDataList,
  patchMasterDataRecord,
  saveMasterDataRecord,
} from "@/lib/api/master-data"
import { errorText } from "@/lib/api/describe-error"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"
import {
  FormErrorAlert,
  useFormServerError,
} from "@/components/shared/form-error"
import { masterDataCodeSchema } from "@/lib/validation/code"

export interface CodeNameRecord {
  id: string
  code: string
  name: string
  active: boolean
}

const name = z.string().trim().min(1, "Name is required")
const typedCode = z.object({ code: masterDataCodeSchema, name })
/** A generated code: never typed, so not sent on create, and unchanged on edit. */
const generatedCode = z.object({ code: z.string(), name })
type Values = z.infer<typeof typedCode>
type Inputs = z.input<typeof typedCode>

export interface CodeNameMasterDataPageProps {
  resource: string
  title: string
  description: string
  singular: string
  collectionPath: string
  detailPath: (id: string) => string
  activatePath: (id: string) => string
  deactivatePath: (id: string) => string
  /** Where DELETE goes; defaults to the detail path. */
  deletePath?: (id: string) => string
  codeTakenKey: string
  /** The server generates the code from a number format: no code field when adding. */
  generatedCode?: boolean
  /** More buttons beside "Add …", such as a preload or an upload. */
  headerActions?: ReactNode
  blockedCode?: string
  blockedMessage?: string
  blockedHref?: (record: CodeNameRecord) => string
}

const filters: DataTableFilterConfig[] = [
  { type: "search", placeholder: "Search code or name…" },
  {
    type: "select",
    paramKey: "active",
    label: "Status",
    placeholder: "Status",
    emptyValue: "__all__",
    options: [
      { value: "__all__", label: "All" },
      { value: "true", label: "Active" },
      { value: "false", label: "Inactive" },
    ],
  },
]

/** A name inside a sentence: lower case, except acronyms such as LGA. */
function inSentence(name: string) {
  return name
    .split(" ")
    .map((word) => (word === word.toUpperCase() ? word : word.toLowerCase()))
    .join(" ")
}

export function CodeNameMasterDataPage(props: CodeNameMasterDataPageProps) {
  const client = useQueryClient()
  const canWrite = useAuthStore((state) =>
    state.hasPermission(PermissionCodes.masterDataWrite)
  )
  const [editing, setEditing] = useState<CodeNameRecord | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [confirming, setConfirming] = useState<CodeNameRecord | null>(null)
  const [blocked, setBlocked] = useState(false)
  const [deleting, setDeleting] = useState<CodeNameRecord | null>(null)
  const form = useForm<Inputs, unknown, Values>({
    resolver: zodResolver(props.generatedCode ? generatedCode : typedCode),
    defaultValues: { code: "", name: "" },
  })
  const serverError = useFormServerError(form, {
    [props.codeTakenKey]: "code",
  })
  const rootKey = queryKeys.masterData.resourceRoot(props.resource)

  const save = useMutation({
    mutationFn: (values: Values) =>
      saveMasterDataRecord<CodeNameRecord, Partial<Values>>(
        props.collectionPath,
        editing ? props.detailPath(editing.id) : null,
        props.generatedCode && !editing ? { name: values.name } : values
      ),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: rootKey })
      notify.success(`${props.singular} saved.`)
      setFormOpen(false)
    },
    onError: serverError.onError,
  })
  const toggle = useMutation({
    mutationFn: (record: CodeNameRecord) =>
      patchMasterDataRecord<CodeNameRecord>(
        record.active
          ? props.deactivatePath(record.id)
          : props.activatePath(record.id)
      ),
    onSuccess: async (_, record) => {
      await client.invalidateQueries({ queryKey: rootKey })
      notify.success(
        `${props.singular} ${record.active ? "deactivated" : "activated"}.`
      )
      setConfirming(null)
    },
    onError: (caught) => {
      const error = normaliseError(caught)
      if (props.blockedCode && error.code === props.blockedCode)
        setBlocked(true)
      else notify.error(errorText(error))
    },
  })

  const openForm = useCallback(
    (record: CodeNameRecord | null) => {
      setEditing(record)
      form.reset({ code: record?.code ?? "", name: record?.name ?? "" })
      setFormOpen(true)
    },
    [form]
  )
  const columns = useMemo<ColumnDef<CodeNameRecord>[]>(
    () => [
      {
        accessorKey: "code",
        header: "Code",
        cell: ({ row }) => (
          <span className="font-mono text-sm">{row.original.code}</span>
        ),
      },
      { accessorKey: "name", header: "Name" },
      {
        accessorKey: "active",
        header: "Status",
        cell: ({ row }) => <ActiveBadge active={row.original.active} />,
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) =>
          canWrite ? (
            <DataTableRowActions
              subjectLabel={row.original.name}
              menuTitle={row.original.code}
              groups={[
                {
                  id: "actions",
                  items: [
                    {
                      id: "edit",
                      label: "Edit",
                      icon: PencilIcon,
                      onSelect: () => openForm(row.original),
                    },
                    {
                      id: "toggle",
                      label: row.original.active ? "Deactivate" : "Activate",
                      icon: PowerIcon,
                      onSelect: () => setConfirming(row.original),
                    },
                    {
                      id: "delete",
                      label: "Delete",
                      icon: Trash2Icon,
                      variant: "destructive",
                      onSelect: () => setDeleting(row.original),
                    },
                  ],
                },
              ]}
            />
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
    ],
    [canWrite, openForm]
  )

  return (
    <PermissionGate
      permission={PermissionCodes.masterDataRead}
      fallback={
        <PermissionDeniedFallback resourceLabel={inSentence(props.title)} />
      }
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title={props.title}
          description={props.description}
          action={
            canWrite ? (
              <div className="flex flex-wrap gap-2">
                {props.headerActions}
                <Button onClick={() => openForm(null)}>
                  Add {inSentence(props.singular)}
                </Button>
              </div>
            ) : null
          }
        />
        <DataTable
          columns={columns}
          queryKey={queryKeys.masterData.resourceLists(props.resource)}
          queryFn={(params) =>
            fetchMasterDataList<CodeNameRecord>(props.collectionPath, params)
          }
          filters={filters}
          what={inSentence(props.title)}
          emptyMessage={`No ${inSentence(props.title)} match your filters.`}
        />
        <Dialog open={formOpen} onOpenChange={setFormOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editing ? "Edit" : "Add"} {inSentence(props.singular)}
              </DialogTitle>
              <DialogDescription>
                {props.generatedCode
                  ? editing
                    ? "The code was generated when it was added, and can't change."
                    : "The code is generated when you save."
                  : "Codes cannot be changed after creation."}
              </DialogDescription>
            </DialogHeader>
            <form
              className="flex flex-col gap-4"
              onSubmit={form.handleSubmit((values) => save.mutate(values))}
            >
              <FieldGroup>
                {props.generatedCode && !editing ? null : (
                  <FormField
                    control={form.control}
                    name="code"
                    label="Code"
                    required={!props.generatedCode}
                    render={({ field, fieldState }) => (
                      <Input
                        {...field}
                        id={field.name}
                        readOnly={Boolean(editing)}
                        aria-readonly={Boolean(editing)}
                        aria-invalid={fieldState.invalid}
                        onChange={(event) =>
                          field.onChange(event.target.value.toUpperCase())
                        }
                      />
                    )}
                  />
                )}
                <FormField
                  control={form.control}
                  name="name"
                  label="Name"
                  required
                  render={({ field, fieldState }) => (
                    <Input
                      {...field}
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                    />
                  )}
                />
              </FieldGroup>
              <FormErrorAlert error={serverError.error} />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFormOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                  Save
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        <DeleteRecordDialog
          record={deleting}
          singular={inSentence(props.singular)}
          path={props.deletePath ?? props.detailPath}
          invalidate={rootKey}
          onClose={() => setDeleting(null)}
        />
        <AlertDialog
          open={Boolean(confirming)}
          onOpenChange={(open) => {
            if (!open) {
              setConfirming(null)
              setBlocked(false)
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {blocked
                  ? `Cannot deactivate ${inSentence(props.singular)}`
                  : `${confirming?.active ? "Deactivate" : "Activate"} ${inSentence(props.singular)}?`}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {blocked
                  ? props.blockedMessage
                  : "This changes whether the record can be selected for new entries."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>
                {blocked ? "Close" : "Cancel"}
              </AlertDialogCancel>
              {blocked && confirming && props.blockedHref ? (
                <Button asChild variant="outline">
                  <Link href={props.blockedHref(confirming)}>
                    View dependent records
                  </Link>
                </Button>
              ) : !blocked && confirming ? (
                <AlertDialogAction
                  onClick={(event) => {
                    event.preventDefault()
                    toggle.mutate(confirming)
                  }}
                >
                  {confirming.active ? "Deactivate" : "Activate"}
                </AlertDialogAction>
              ) : null}
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </PermissionGate>
  )
}
