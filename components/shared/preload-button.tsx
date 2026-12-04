"use client"

import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query"
import { DownloadIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { normaliseError } from "@/lib/api/client"
import { errorText } from "@/lib/api/describe-error"
import { postMasterDataAction } from "@/lib/api/master-data"
import { notify } from "@/lib/notify"

/**
 * Loads a standard list into master data, such as the state's LGAs or the standard professions
 * (demo feedback, 4 Dec 2026). The server skips names already there, so pressing it again adds nothing.
 */
export function PreloadButton({
  path,
  label,
  invalidate,
  done,
}: {
  path: string
  label: string
  invalidate: QueryKey
  /** The message once loaded, from how many were added. */
  done: (added: number) => string
}) {
  const client = useQueryClient()
  const load = useMutation({
    mutationFn: () => postMasterDataAction<{ added: number }>(path),
    onSuccess: async (result) => {
      await client.invalidateQueries({ queryKey: invalidate })
      notify.success(done(result.added))
    },
    onError: (caught) => notify.error(errorText(normaliseError(caught))),
  })

  return (
    <Button
      type="button"
      variant="outline"
      disabled={load.isPending}
      onClick={() => load.mutate()}
    >
      <DownloadIcon data-icon="inline-start" />
      {load.isPending ? "Loading…" : label}
    </Button>
  )
}
