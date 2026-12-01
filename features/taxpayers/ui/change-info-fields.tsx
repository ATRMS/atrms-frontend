"use client"

import { format } from "date-fns"
import { LockIcon } from "lucide-react"
import { useState } from "react"

import {
  CHANGE_REMARKS_MAX,
  changeInfoProblems,
  changeInfoServerError,
  emptyChangeInfo,
  toChangeInfoPayload,
  type ChangeInfo,
  type ChangeInfoErrors,
} from "@/features/taxpayers/lib/change-info"
import type { ChangeInfoPayload } from "@/features/taxpayers/types"
import type { ApiError } from "@/types/api"
import { IsoDatePicker } from "@/components/shared/iso-date-picker"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const today = () => format(new Date(), "yyyy-MM-dd")

/**
 * The state of "About this change" for one edit form. `active` is false before approval: then
 * nothing is shown or sent.
 */
export function useChangeInfo(active: boolean) {
  const [info, setInfo] = useState<ChangeInfo>(() => emptyChangeInfo(today()))
  const [errors, setErrors] = useState<ChangeInfoErrors>({})

  return {
    active,
    /** Back to today, by an officer, before each edit. */
    reset() {
      setInfo(emptyChangeInfo(today()))
      setErrors({})
    },
    /** The fields to send with the edit, or null (with the errors shown) when the form refuses them. */
    payload(): ChangeInfoPayload | null {
      if (!active) return {}
      const problems = changeInfoProblems(info, today())
      setErrors(problems)
      return Object.keys(problems).length > 0 ? null : toChangeInfoPayload(info)
    },
    /** True when a refused edit's error went under one of these fields. */
    applyServerError(err: ApiError): boolean {
      const shown = active ? changeInfoServerError(err) : null
      if (shown) setErrors(shown)
      return shown !== null
    },
    fieldsProps: { value: info, onChange: setInfo, errors },
  }
}

/** The lock beside a name, NIN or CAC number the user may not change (TASK-F811). */
export function IdentityLock() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className="inline-flex text-muted-foreground"
          aria-label="Locked: needs the change-identity permission"
        >
          <LockIcon className="size-3.5" aria-hidden="true" />
        </span>
      </TooltipTrigger>
      <TooltipContent>Needs the change-identity permission</TooltipContent>
    </Tooltip>
  )
}

/**
 * "About this change", at the foot of an approved taxpayer's edit form (TASK-F811): when the change
 * took effect, whether an employer reported it (and when), and a remark kept with the version.
 */
export function ChangeInfoFields({
  value,
  onChange,
  errors,
  idPrefix,
}: {
  value: ChangeInfo
  onChange: (next: ChangeInfo) => void
  errors: ChangeInfoErrors
  idPrefix: string
}) {
  const set = (patch: Partial<ChangeInfo>) => onChange({ ...value, ...patch })
  const id = (name: string) => `${idPrefix}-${name}`

  return (
    <FieldSet className="gap-4 border-t pt-6">
      <FieldLegend>About this change</FieldLegend>
      <FieldDescription>
        Every change to an approved taxpayer is kept as a new version of its
        particulars.
      </FieldDescription>
      <div className="grid gap-4 md:grid-cols-2">
        <Field data-invalid={Boolean(errors.effectiveFrom)}>
          <FieldLabel htmlFor={id("effective-from")}>Took effect on</FieldLabel>
          <IsoDatePicker
            id={id("effective-from")}
            value={value.effectiveFrom}
            onChange={(effectiveFrom) => set({ effectiveFrom })}
            invalid={Boolean(errors.effectiveFrom)}
            placeholder="Today"
            disableFuture
          />
          <FieldError>{errors.effectiveFrom}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.source)}>
          <FieldLabel id={id("source-label")}>Reported by</FieldLabel>
          <RadioGroup
            aria-labelledby={id("source-label")}
            value={value.source}
            onValueChange={(source) =>
              set({ source: source as ChangeInfo["source"] })
            }
            className="flex flex-wrap gap-4"
          >
            <div className="flex items-center gap-2">
              <RadioGroupItem value="OFFICER" id={id("source-officer")} />
              <Label htmlFor={id("source-officer")}>An officer</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem
                value="EMPLOYER_NOTICE"
                id={id("source-employer")}
              />
              <Label htmlFor={id("source-employer")}>An employer notice</Label>
            </div>
          </RadioGroup>
          <FieldError>{errors.source}</FieldError>
        </Field>
        {value.source === "EMPLOYER_NOTICE" ? (
          <Field data-invalid={Boolean(errors.reportedOn)}>
            <FieldLabel htmlFor={id("reported-on")}>
              Employer reported it on
              <span aria-hidden="true">*</span>
            </FieldLabel>
            <IsoDatePicker
              id={id("reported-on")}
              value={value.reportedOn}
              onChange={(reportedOn) => set({ reportedOn })}
              invalid={Boolean(errors.reportedOn)}
              placeholder="Pick the notice date"
              disableFuture
            />
            <FieldDescription>
              A notice reported more than the notice period after the change is
              marked late.
            </FieldDescription>
            <FieldError>{errors.reportedOn}</FieldError>
          </Field>
        ) : null}
      </div>
      <Field data-invalid={Boolean(errors.remarks)}>
        <FieldLabel htmlFor={id("remarks")}>Remarks</FieldLabel>
        <Textarea
          id={id("remarks")}
          value={value.remarks}
          maxLength={CHANGE_REMARKS_MAX}
          rows={2}
          onChange={(e) => set({ remarks: e.target.value })}
          aria-invalid={Boolean(errors.remarks)}
        />
        <FieldError>{errors.remarks}</FieldError>
      </Field>
    </FieldSet>
  )
}
