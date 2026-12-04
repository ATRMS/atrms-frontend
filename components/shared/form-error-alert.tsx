"use client"

import { useEffect, useRef } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"

/**
 * A refused save's message at the top of a form. It scrolls itself into view when it appears, so an
 * officer who pressed save at the bottom of a long form sees why nothing happened.
 */
export function FormErrorAlert({ message }: { message: string | null }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (message) {
      ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
    }
  }, [message])

  if (!message) return null
  return (
    <Alert ref={ref} variant="destructive">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}
