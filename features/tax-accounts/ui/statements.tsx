"use client"

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { DownloadIcon } from "lucide-react"
import { useState } from "react"

import { IsoDatePicker } from "@/components/shared/iso-date-picker"
import { LanguageName } from "@/components/shared/language-name"
import { LoadError } from "@/components/shared/load-error"
import { TopFormError } from "@/components/shared/top-form-error"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { normaliseError } from "@/lib/api/client"
import { errorText } from "@/lib/api/describe-error"
import { formatDay } from "@/lib/format-day"
import { formatBalance, standingOf } from "@/lib/money"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"
import {
  downloadDocument,
  fetchStatements,
  makeStatement,
} from "@/features/tax-accounts/api/tax-accounts-api"
import type {
  StatementDocument,
  TaxTypeBalance,
} from "@/features/tax-accounts/types"

const ALL = "__all__"

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** A statement's closing balance arrives as a plain decimal string; this puts it in words. */
export function closingInWords(statement: StatementDocument) {
  const amount = statement.details.closingBalance
  return formatBalance({ amount, currency: "NGN" }, standingOf(amount))
}

function DownloadButton({ statement }: { statement: StatementDocument }) {
  const download = useMutation({
    mutationFn: () => downloadDocument(statement.id, statement.fileName),
    onError: (error) => notify.error(errorText(error)),
  })
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={download.isPending}
      onClick={() => download.mutate()}
      aria-label={`Download statement version ${statement.version}`}
    >
      {download.isPending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <DownloadIcon data-icon="inline-start" />
      )}
      Download
    </Button>
  )
}

/** The Statements sub-tab (TASK-F907): every statement made, newest first. Each is kept as made. */
export function Statements({
  accountId,
  taxTypes,
}: {
  accountId: string
  taxTypes: TaxTypeBalance[]
}) {
  const [page, setPage] = useState(0)
  const query = useQuery({
    queryKey: [...queryKeys.taxAccounts.statements(accountId), page],
    queryFn: () => fetchStatements(accountId, page),
    placeholderData: keepPreviousData,
  })
  const typeName = (id: string | null) =>
    id
      ? (taxTypes.find((t) => t.taxTypeId === id)?.taxTypeName ??
        "One tax type")
      : "All"

  if (query.isError)
    return (
      <LoadError
        error={query.error}
        what="the statements"
        onRetry={() => query.refetch()}
      />
    )
  if (query.isPending) return <Skeleton className="h-40 w-full" />
  if (!query.data.data.length)
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyTitle>No statements yet</EmptyTitle>
          <EmptyDescription>
            Download statement makes the first one, as version 1.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  const pages = Math.max(1, Math.ceil(query.data.meta.total / 20))
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Version</TableHead>
              <TableHead>Period</TableHead>
              <TableHead>Tax type</TableHead>
              <TableHead className="text-right">Closing balance</TableHead>
              <TableHead>Language</TableHead>
              <TableHead>Made on</TableHead>
              <TableHead>Verification code</TableHead>
              <TableHead>
                <span className="sr-only">Download</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.data.data.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="tabular-nums">{s.version}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {formatDay(s.details.from)} to {formatDay(s.details.to)}
                </TableCell>
                <TableCell>{typeName(s.details.taxTypeId)}</TableCell>
                <TableCell className="text-right whitespace-nowrap tabular-nums">
                  {closingInWords(s)}
                </TableCell>
                <TableCell>
                  <LanguageName code={s.language} />
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {formatDay(s.createdAt.slice(0, 10))}
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {s.verificationCode}
                </TableCell>
                <TableCell>
                  <DownloadButton statement={s} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-sm text-muted-foreground">
        Each statement is kept as it was made. A new one is a new version.
      </p>
      {pages > 1 ? (
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            Newer
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page + 1} of {pages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page + 1 >= pages}
            onClick={() => setPage(page + 1)}
          >
            Older
          </Button>
        </div>
      ) : null}
    </div>
  )
}

/** Download statement (TASK-F907): makes a new version, then saves its PDF at once. */
export function StatementDialog({
  accountId,
  taxTypes,
  open,
  onOpenChange,
}: {
  accountId: string
  taxTypes: TaxTypeBalance[]
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const client = useQueryClient()
  const [from, setFrom] = useState(`${new Date().getFullYear()}-01-01`)
  const [to, setTo] = useState(today())
  const [taxTypeId, setTaxTypeId] = useState<string>(ALL)
  const [error, setError] = useState<{
    field: "from" | "to" | null
    message: string
  } | null>(null)

  const make = useMutation({
    mutationFn: async () => {
      const statement = await makeStatement(accountId, {
        from,
        to,
        taxTypeId: taxTypeId === ALL ? undefined : taxTypeId,
      })
      await downloadDocument(statement.id, statement.fileName)
      return statement
    },
    onMutate: () => setError(null),
    onSuccess: (statement) => {
      notify.success(
        `Statement version ${statement.version} made. Verification code ${statement.verificationCode}.`
      )
      void client.invalidateQueries({
        queryKey: queryKeys.taxAccounts.statements(accountId),
      })
      onOpenChange(false)
    },
    onError: (caught) => {
      const api = normaliseError(caught)
      const fieldError = api.fieldErrors?.find(
        (f) => f.field === "from" || f.field === "to"
      )
      if (fieldError)
        setError({
          field: fieldError.field as "from" | "to",
          message: fieldError.message,
        })
      else if (api.messageKey === "tax-account.statement.invalid")
        setError({ field: "from", message: api.message })
      else setError({ field: null, message: errorText(caught) })
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Download a statement</DialogTitle>
          <DialogDescription>
            A PDF with every entry and its running balance, the arrears on the
            last day, and a QR code to verify it, in the taxpayer&apos;s
            language.
          </DialogDescription>
        </DialogHeader>
        <TopFormError message={error && !error.field ? error.message : null} />
        <FieldGroup className="gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={error?.field === "from"}>
              <FieldLabel htmlFor="statement-from">From</FieldLabel>
              <IsoDatePicker
                id="statement-from"
                value={from}
                onChange={setFrom}
                invalid={error?.field === "from"}
                placeholder="Choose a day"
              />
              <FieldError
                errors={
                  error?.field === "from"
                    ? [{ message: error.message }]
                    : undefined
                }
              />
            </Field>
            <Field data-invalid={error?.field === "to"}>
              <FieldLabel htmlFor="statement-to">To</FieldLabel>
              <IsoDatePicker
                id="statement-to"
                value={to}
                onChange={setTo}
                invalid={error?.field === "to"}
                placeholder="Choose a day"
              />
              <FieldError
                errors={
                  error?.field === "to"
                    ? [{ message: error.message }]
                    : undefined
                }
              />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="statement-tax-type">Tax type</FieldLabel>
            <Select value={taxTypeId} onValueChange={setTaxTypeId}>
              <SelectTrigger id="statement-tax-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>All tax types</SelectItem>
                  {taxTypes.map((t) => (
                    <SelectItem key={t.taxTypeId} value={t.taxTypeId}>
                      {t.taxTypeName} ({t.taxTypeCode})
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <FieldDescription>A period of at most 20 years.</FieldDescription>
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={make.isPending || !from || !to}
            onClick={() => make.mutate()}
          >
            {make.isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <DownloadIcon data-icon="inline-start" />
            )}
            {make.isPending ? "Making the statement…" : "Make statement"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
