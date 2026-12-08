"use client"

import { useMutation } from "@tanstack/react-query"
import { PlusIcon, XIcon } from "lucide-react"
import { useState } from "react"
import {
  Controller,
  useFieldArray,
  type ArrayPath,
  type Control,
  type FieldPath,
  type FieldValues,
  type UseFormSetError,
} from "react-hook-form"

import { FormField } from "@/components/shared/form-field"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { normaliseError } from "@/lib/api/client"
import { applyApiFieldErrors } from "@/lib/form-errors"

/** An amount in naira: digits with an optional point; commas are fine and stripped before sending. */
export function MoneyField<T extends FieldValues>({
  control,
  name,
  label,
  required,
  description,
}: {
  control: Control<T>
  name: FieldPath<T>
  label: string
  required?: boolean
  description?: string
}) {
  return (
    <FormField
      control={control}
      name={name}
      label={label}
      required={required}
      description={description}
      render={({ field, fieldState }) => (
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>₦</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput
            {...field}
            id={field.name}
            inputMode="decimal"
            autoComplete="off"
            className="text-right tabular-nums"
            aria-invalid={fieldState.invalid}
          />
        </InputGroup>
      )}
    />
  )
}

export const RENT_EVIDENCE =
  "The landlord's details, the property address and proof of payment are on file"

export function CheckboxField<T extends FieldValues>({
  control,
  name,
  label,
}: {
  control: Control<T>
  name: FieldPath<T>
  label: string
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field orientation="horizontal">
          <Checkbox
            id={field.name}
            checked={field.value === true}
            onCheckedChange={(checked) => field.onChange(checked === true)}
          />
          <FieldLabel htmlFor={field.name} className="font-normal">
            {label}
          </FieldLabel>
        </Field>
      )}
    />
  )
}

export function YearField<T extends FieldValues>({
  control,
  name,
  label = "Tax year",
}: {
  control: Control<T>
  name: FieldPath<T>
  label?: string
}) {
  return (
    <FormField
      control={control}
      name={name}
      label={label}
      required
      render={({ field, fieldState }) => (
        <Input
          {...field}
          id={field.name}
          inputMode="numeric"
          className="max-w-32"
          aria-invalid={fieldState.invalid}
        />
      )}
    />
  )
}

function RemoveButton({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      onClick={onClick}
    >
      <XIcon />
    </Button>
  )
}

/**
 * Lines of an amount with either a typed label (income, levies) or a type from a list (deductions,
 * credits). The row layout keeps the amount in a fixed column so the figures line up.
 */
export function LineList<T extends FieldValues>({
  control,
  name,
  legend,
  addLabel,
  max,
  options,
}: {
  control: Control<T>
  name: ArrayPath<T>
  legend: string
  addLabel: string
  max: number
  /** A type to choose (deductions, credits); without it each line takes a typed label. */
  options?: Record<string, string>
}) {
  const { fields, append, remove } = useFieldArray({ control, name })
  const first = options ? Object.keys(options)[0] : undefined
  return (
    <FieldSet className="gap-2">
      <FieldLegend variant="label">{legend}</FieldLegend>
      {fields.map((row, index) => {
        const base = `${name}.${index}` as string
        return (
          <div
            key={row.id}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,11rem)_auto] items-start gap-2"
          >
            {options ? (
              <FormField
                control={control}
                name={`${base}.type` as FieldPath<T>}
                label={`${legend} ${index + 1}: type`}
                labelClassName="sr-only"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id={field.name} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {Object.entries(options).map(([value, text]) => (
                          <SelectItem key={value} value={value}>
                            {text}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                )}
              />
            ) : (
              <FormField
                control={control}
                name={`${base}.label` as FieldPath<T>}
                label={`${legend} ${index + 1}: name`}
                labelClassName="sr-only"
                render={({ field, fieldState }) => (
                  <Input
                    {...field}
                    id={field.name}
                    aria-invalid={fieldState.invalid}
                  />
                )}
              />
            )}
            <FormField
              control={control}
              name={`${base}.amount` as FieldPath<T>}
              label={`${legend} ${index + 1}: amount`}
              labelClassName="sr-only"
              render={({ field, fieldState }) => (
                <InputGroup>
                  <InputGroupAddon>
                    <InputGroupText>₦</InputGroupText>
                  </InputGroupAddon>
                  <InputGroupInput
                    {...field}
                    id={field.name}
                    inputMode="decimal"
                    autoComplete="off"
                    className="text-right tabular-nums"
                    aria-invalid={fieldState.invalid}
                  />
                </InputGroup>
              )}
            />
            <RemoveButton
              label={`Remove ${legend.toLowerCase()} line ${index + 1}`}
              onClick={() => remove(index)}
            />
          </div>
        )
      })}
      {fields.length < max ? (
        <div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              append(
                (options
                  ? { type: first, amount: "" }
                  : { label: "", amount: "" }) as never
              )
            }
          >
            <PlusIcon data-icon="inline-start" />
            {addLabel}
          </Button>
        </div>
      ) : null}
    </FieldSet>
  )
}

export function CalculateActions({
  pending,
  onClear,
}: {
  pending: boolean
  onClear: () => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="submit" disabled={pending} className="flex-1">
        {pending ? <Spinner data-icon="inline-start" /> : null}
        Calculate
      </Button>
      <Button type="button" variant="ghost" onClick={onClear}>
        Clear
      </Button>
    </div>
  )
}

/**
 * Runs one calculation. A refusal about a field goes under that field; anything else (a missing
 * statutory parameter, a calculation that can't be done) is kept for the result side.
 */
export function useCalculation<TForm extends FieldValues, TReq, TRes>(
  mutationFn: (request: TReq) => Promise<TRes>,
  setError: UseFormSetError<TForm>,
  knownFields: readonly string[]
) {
  const [error, setTopError] = useState<unknown>(null)
  const mutation = useMutation({
    mutationFn,
    onMutate: () => setTopError(null),
    onError: (caught) => {
      const api = normaliseError(caught)
      const placed =
        api.status === 400 &&
        applyApiFieldErrors(api, setError, {}, knownFields)
      if (!placed) setTopError(caught)
    },
  })
  return {
    run: mutation.mutate,
    result: mutation.data,
    pending: mutation.isPending,
    error,
    reset: () => {
      mutation.reset()
      setTopError(null)
    },
  }
}
