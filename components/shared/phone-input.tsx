"use client"

import * as React from "react"

import { Input } from "@/components/ui/input"
import { compactPhone, formatPhone, limitPhone } from "@/lib/phone"

type PhoneInputProps = Omit<
  React.ComponentProps<typeof Input>,
  "value" | "onChange" | "type"
> & {
  value: string | null | undefined
  /** Receives the compact number: digits with an optional leading +. */
  onChange: (value: string) => void
}

/**
 * A phone field that shows the number grouped (0803 123 4567) while the form keeps it compact
 * (08031234567). Use it for every phone number a person types.
 */
export function PhoneInput({
  value,
  onChange,
  placeholder = "0803 123 4567",
  ...props
}: PhoneInputProps) {
  return (
    <Input
      {...props}
      type="tel"
      inputMode="tel"
      autoComplete={props.autoComplete ?? "tel"}
      placeholder={placeholder}
      value={formatPhone(value ?? "")}
      onChange={(event) =>
        onChange(limitPhone(compactPhone(event.target.value)))
      }
    />
  )
}
