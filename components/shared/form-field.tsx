"use client"

import type { ReactNode } from "react"
import {
  Controller,
  type ControllerProps,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"

type SharedFormFieldProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
  TTransformedValues extends FieldValues = TFieldValues,
> = Omit<ControllerProps<TFieldValues, TName, TTransformedValues>, "render"> & {
  description?: ReactNode
  label: string
  /** For a label that only screen readers need, such as "sr-only" on a row of a list. */
  labelClassName?: string
  /** Shown after the label, e.g. a lock icon. */
  labelAddon?: ReactNode
  required?: boolean
  render: ControllerProps<TFieldValues, TName, TTransformedValues>["render"]
}

export function FormField<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
  TTransformedValues extends FieldValues = TFieldValues,
>({
  description,
  label,
  labelClassName,
  labelAddon,
  required = false,
  render,
  ...controllerProps
}: SharedFormFieldProps<TFieldValues, TName, TTransformedValues>) {
  return (
    <Controller
      {...controllerProps}
      render={(renderProps) => {
        const error = renderProps.fieldState.error

        return (
          <Field data-invalid={Boolean(error)}>
            <FieldLabel
              htmlFor={renderProps.field.name}
              className={labelClassName}
            >
              {label}
              {required ? <span aria-hidden="true">*</span> : null}
              {labelAddon}
            </FieldLabel>
            {render(renderProps)}
            {description ? (
              <FieldDescription>{description}</FieldDescription>
            ) : null}
            <FieldError errors={error ? [error] : undefined} />
          </Field>
        )
      }}
    />
  )
}
