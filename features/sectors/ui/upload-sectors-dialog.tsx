"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { UploadIcon } from "lucide-react"
import { useState } from "react"

import { ApiErrorAlert } from "@/components/shared/api-error-alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  SECTOR_TEMPLATE,
  uploadRowProblems,
  type UploadRowProblem,
} from "@/features/sectors/lib/sector-upload"
import type { CodeNameRecord } from "@/components/shared/code-name-master-data-page"
import { normaliseError } from "@/lib/api/client"
import { apiPaths } from "@/lib/api/endpoints"
import { uploadMasterDataFile } from "@/lib/api/master-data"
import { notify } from "@/lib/notify"
import { queryKeys } from "@/lib/query-keys"
import type { ApiError } from "@/types/api"

/**
 * Adds many sectors from one CSV file (demo feedback, 4 Dec 2026). Codes are generated. The server
 * checks every row first: one bad row saves nothing, and each problem is listed by line.
 */
export function UploadSectorsButton() {
  const client = useQueryClient()
  const [open, setOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [refusal, setRefusal] = useState<ApiError | null>(null)
  const [problems, setProblems] = useState<UploadRowProblem[]>([])

  const upload = useMutation({
    mutationFn: (chosen: File) =>
      uploadMasterDataFile<{ created: CodeNameRecord[] }>(
        apiPaths.masterData.sectorsImport,
        chosen
      ),
    onSuccess: async (result) => {
      await client.invalidateQueries({
        queryKey: queryKeys.masterData.resourceRoot("sectors"),
      })
      const n = result.created.length
      notify.success(`${n} ${n === 1 ? "sector" : "sectors"} added.`)
      close(false)
    },
    onError: (caught) => {
      const error = normaliseError(caught)
      setRefusal(error)
      setProblems(uploadRowProblems(error))
    },
  })

  function close(next: boolean) {
    setOpen(next)
    if (!next) {
      setFile(null)
      setRefusal(null)
      setProblems([])
    }
  }

  const templateHref = `data:text/csv;charset=utf-8,${encodeURIComponent(SECTOR_TEMPLATE)}`

  return (
    <>
      <Button type="button" variant="outline" onClick={() => close(true)}>
        <UploadIcon data-icon="inline-start" />
        Upload sectors
      </Button>
      <Dialog open={open} onOpenChange={close}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload sectors</DialogTitle>
            <DialogDescription>
              A CSV file whose first line is <code>name</code>, then one sector
              per line. Codes are generated. If any line has a problem, nothing
              is added.
            </DialogDescription>
          </DialogHeader>
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              if (file) upload.mutate(file)
            }}
          >
            <Field>
              <FieldLabel htmlFor="sector-file">File</FieldLabel>
              <Input
                id="sector-file"
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => {
                  setFile(event.target.files?.[0] ?? null)
                  setRefusal(null)
                  setProblems([])
                }}
              />
              <FieldDescription>
                At most 500 sectors.{" "}
                <a
                  href={templateHref}
                  download="sectors.csv"
                  className="underline underline-offset-4"
                >
                  Download an example file
                </a>
              </FieldDescription>
            </Field>
            {refusal ? (
              <ApiErrorAlert
                error={{ message: refusal.message, traceId: refusal.traceId }}
                title="Nothing was added"
              />
            ) : null}
            {problems.length > 0 ? (
              <ul
                aria-label="Lines to fix"
                className="max-h-48 list-disc overflow-y-auto pl-5 text-sm"
              >
                {problems.map((p) => (
                  <li key={p.line}>{p.message}</li>
                ))}
              </ul>
            ) : null}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => close(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!file || upload.isPending}>
                {upload.isPending ? "Uploading…" : "Upload"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
