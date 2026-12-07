"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { DownloadIcon, FileTextIcon, UploadIcon } from "lucide-react"
import { useRef } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { errorText } from "@/lib/api/describe-error"
import { notify } from "@/lib/notify"
import {
  fetchFiles,
  sizeText,
  uploadFile,
  type FileOwner,
} from "@/features/assessment/api/files"
import { fetchAttachmentLink } from "@/features/tax-accounts/api/tax-accounts-api"
import { evidenceErrorText } from "@/features/tax-accounts/ui/opening-balance-review.page"

export const filesKey = (ownerType: FileOwner, ownerId: string) =>
  ["attachments", ownerType, ownerId] as const

/**
 * A record's files, with Download and, when `canAttach`, an Attach control (TASK-F1002, F1010).
 * `hideTypes` leaves out generated documents that have their own card, such as a decision letter.
 */
export function FilesCard({
  ownerType,
  ownerId,
  documentType,
  title,
  description,
  canAttach,
  attachLabel = "Attach a file",
  hideTypes = [],
}: {
  ownerType: FileOwner
  ownerId: string
  documentType: string
  title: string
  description?: string
  canAttach: boolean
  attachLabel?: string
  hideTypes?: string[]
}) {
  const client = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const files = useQuery({
    queryKey: filesKey(ownerType, ownerId),
    queryFn: () => fetchFiles(ownerType, ownerId),
  })
  const upload = useMutation({
    mutationFn: (file: File) =>
      uploadFile(ownerType, ownerId, documentType, file),
    onSuccess: () => {
      notify.success("File attached. It is being checked for viruses.")
      void client.invalidateQueries({ queryKey: filesKey(ownerType, ownerId) })
    },
    onError: (error) => notify.error(errorText(error)),
  })
  const download = useMutation({
    mutationFn: (id: string) => fetchAttachmentLink(id),
    onSuccess: (link) =>
      window.open(link.downloadUrl, "_blank", "noopener,noreferrer"),
    onError: (error) => notify.error(evidenceErrorText(error)),
  })
  const shown = (files.data ?? []).filter(
    (f) => !hideTypes.includes(f.documentType)
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {files.isPending ? (
          <Skeleton className="h-14 w-full" />
        ) : shown.length === 0 ? (
          <p className="text-sm text-muted-foreground">No files yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {shown.map((f) => (
              <li
                key={f.id}
                className="flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2"
              >
                <FileTextIcon
                  aria-hidden
                  className="size-5 shrink-0 text-primary"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{f.fileName}</p>
                  <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {sizeText(f.sizeBytes)}
                    {f.scanStatus === "PENDING" ? (
                      <Badge variant="secondary">
                        Being checked for viruses
                      </Badge>
                    ) : f.scanStatus === "INFECTED" ? (
                      <Badge variant="destructive">A virus was found</Badge>
                    ) : null}
                  </p>
                </div>
                {f.scanStatus !== "INFECTED" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={download.isPending}
                    onClick={() => download.mutate(f.id)}
                  >
                    <DownloadIcon data-icon="inline-start" />
                    Download
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {canAttach ? (
          <>
            <input
              ref={input}
              type="file"
              accept="application/pdf,image/*"
              className="sr-only"
              aria-label={attachLabel}
              onChange={(e) => {
                const chosen = e.target.files?.[0]
                if (chosen) upload.mutate(chosen)
                e.target.value = ""
              }}
            />
            <Button
              type="button"
              variant="outline"
              className="self-start"
              disabled={upload.isPending}
              onClick={() => input.current?.click()}
            >
              {upload.isPending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <UploadIcon data-icon="inline-start" />
              )}
              {upload.isPending ? "Uploading…" : attachLabel}
            </Button>
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}
