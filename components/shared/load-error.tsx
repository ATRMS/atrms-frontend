"use client"

import { CircleAlertIcon, RotateCwIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { describeError } from "@/lib/api/describe-error"

/**
 * What a page or table shows when its data didn't load, in place of the data: never an empty
 * form or an empty list, which would read as "there is nothing".
 */
export function LoadError({
  error,
  what,
  onRetry,
}: {
  error: unknown
  /** What was being loaded, in plain words: "tax offices", "the authority profile". */
  what: string
  onRetry?: () => void
}) {
  const view = describeError(error, what)
  const canRetry =
    onRetry && view.kind !== "forbidden" && view.kind !== "signed-out"
  return (
    <Alert variant="destructive" className="text-left">
      <CircleAlertIcon aria-hidden />
      <AlertTitle>{view.title}</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-2">
        <span>{view.message}</span>
        {view.traceId ? (
          <span className="text-xs">Reference: {view.traceId}</span>
        ) : null}
        {canRetry ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onRetry()}
          >
            <RotateCwIcon data-icon="inline-start" />
            Try again
          </Button>
        ) : null}
      </AlertDescription>
    </Alert>
  )
}
