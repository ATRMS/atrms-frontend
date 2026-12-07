"use client"

import { useMutation, useQuery } from "@tanstack/react-query"
import { TriangleAlertIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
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
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { normaliseError } from "@/lib/api/client"
import { errorText } from "@/lib/api/describe-error"
import { formatNaira } from "@/lib/money"
import { TaxpayerPicker } from "@/features/assessment/ui/taxpayer-picker"
import {
  assessFromReturn,
  createAssessment,
  fetchAssessments,
} from "@/features/assessments/api/assessments-api"
import { fetchReturns } from "@/features/returns/api/returns-api"

type Kind = "FROM_RETURN" | "BEST_OF_JUDGEMENT" | "ADDITIONAL" | "JEOPARDY"

const KINDS: { value: Kind; title: string; description: string }[] = [
  {
    value: "FROM_RETURN",
    title: "From a return",
    description:
      "Adopts an accepted return: its figures, credits and any late filing penalty.",
  },
  {
    value: "BEST_OF_JUDGEMENT",
    title: "Best of judgement",
    description:
      "No return, or one the Service doesn't accept. State the basis.",
  },
  {
    value: "ADDITIONAL",
    title: "Additional",
    description:
      "More tax for a year already assessed; only the difference is charged.",
  },
  {
    value: "JEOPARDY",
    title: "Jeopardy",
    description:
      "The tax is at risk, for example the taxpayer is leaving the state. State the basis.",
  },
]

/** At least 20 characters, as the backend asks of a stated basis (BR-10). */
export const BASIS_MIN = 20

/** What the dialog still needs before it can create, or null when it's ready (TASK-F1005). */
export function missingForNew(input: {
  taxpayerId: string
  taxYear: string
  kind: Kind
  returnId: string
  originalId: string
  basis: string
}): string | null {
  if (!input.taxpayerId) return "Choose the taxpayer."
  if (!/^\d{4}$/.test(input.taxYear)) return "Enter the tax year."
  if (input.kind === "FROM_RETURN" && !input.returnId)
    return "Choose the accepted return."
  if (input.kind === "ADDITIONAL" && !input.originalId)
    return "Choose the assessment it adds to."
  if (
    (input.kind === "BEST_OF_JUDGEMENT" || input.kind === "JEOPARDY") &&
    input.basis.trim().length < BASIS_MIN
  )
    return `State the basis in at least ${BASIS_MIN} characters.`
  return null
}

/** A new assessment (TASK-F1005): its type decides what it needs. */
export function NewAssessmentDialog({
  open,
  onOpenChange,
  taxpayerId: givenTaxpayer = "",
  taxYear: givenYear,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  taxpayerId?: string
  taxYear?: number
}) {
  const router = useRouter()
  const [taxpayerId, setTaxpayerId] = useState(givenTaxpayer)
  const [taxYear, setTaxYear] = useState(
    String(givenYear ?? new Date().getFullYear() - 1)
  )
  const [kind, setKind] = useState<Kind>("FROM_RETURN")
  const [returnId, setReturnId] = useState("")
  const [originalId, setOriginalId] = useState("")
  const [basis, setBasis] = useState("")
  const year = /^\d{4}$/.test(taxYear) ? Number(taxYear) : undefined

  const returns = useQuery({
    queryKey: ["returns", "adoptable", taxpayerId, year],
    queryFn: () =>
      fetchReturns({
        page: 0,
        size: 20,
        taxpayerId,
        taxYear: year,
        status: "FINALIZED",
      }),
    enabled: kind === "FROM_RETURN" && Boolean(taxpayerId && year),
  })
  const originals = useQuery({
    queryKey: ["assessments", "originals", taxpayerId, year],
    queryFn: () =>
      fetchAssessments({
        page: 0,
        size: 20,
        taxpayerId,
        taxYear: year,
        status: "FINALIZED",
      }),
    enabled: kind === "ADDITIONAL" && Boolean(taxpayerId && year),
  })
  const create = useMutation({
    mutationFn: () =>
      kind === "FROM_RETURN"
        ? assessFromReturn(returnId)
        : createAssessment({
            taxpayerId,
            taxYear: year!,
            type: kind,
            originalAssessmentId:
              kind === "ADDITIONAL" ? originalId : undefined,
            basis: kind === "ADDITIONAL" ? undefined : basis.trim(),
            inputs: {},
          }),
    onSuccess: (a) => {
      onOpenChange(false)
      router.push(`/assessment/assessments/${encodeURIComponent(a.id)}`)
    },
  })
  const missing = missingForNew({
    taxpayerId,
    taxYear,
    kind,
    returnId,
    originalId,
    basis,
  })
  const api = create.error ? normaliseError(create.error) : null
  const basisError =
    api?.messageKey === "assessment.basis.required" ? api.message : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New assessment</DialogTitle>
          <DialogDescription>
            Its number and payment reference (ATRN) are issued when you create
            it, and never change.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
            <Field>
              <FieldLabel htmlFor="new-assessment-taxpayer">
                Taxpayer
              </FieldLabel>
              <TaxpayerPicker
                id="new-assessment-taxpayer"
                value={taxpayerId}
                onValueChange={setTaxpayerId}
                disabled={Boolean(givenTaxpayer)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-assessment-year">Tax year</FieldLabel>
              <Input
                id="new-assessment-year"
                inputMode="numeric"
                value={taxYear}
                onChange={(e) => setTaxYear(e.target.value.trim())}
              />
            </Field>
          </div>
          <FieldSet>
            <FieldLegend variant="label">Type</FieldLegend>
            <RadioGroup value={kind} onValueChange={(v) => setKind(v as Kind)}>
              {KINDS.map((k) => (
                <FieldLabel key={k.value} htmlFor={`kind-${k.value}`}>
                  <Field orientation="horizontal">
                    <RadioGroupItem value={k.value} id={`kind-${k.value}`} />
                    <FieldContent>
                      <FieldTitle>{k.title}</FieldTitle>
                      <FieldDescription>{k.description}</FieldDescription>
                    </FieldContent>
                  </Field>
                </FieldLabel>
              ))}
            </RadioGroup>
          </FieldSet>
          {kind === "FROM_RETURN" ? (
            <Field>
              <FieldLabel htmlFor="new-assessment-return">
                Accepted return
              </FieldLabel>
              <Select value={returnId} onValueChange={setReturnId}>
                <SelectTrigger id="new-assessment-return" className="w-full">
                  <SelectValue
                    placeholder={
                      returns.data && returns.data.items.length === 0
                        ? "No accepted return for this year"
                        : "Choose the return"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {(returns.data?.items ?? [])
                      .filter((r) => !r.assessmentId)
                      .map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.returnNumber}
                          {r.late ? " · late" : ""}
                        </SelectItem>
                      ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          ) : null}
          {kind === "ADDITIONAL" ? (
            <Field>
              <FieldLabel htmlFor="new-assessment-original">Adds to</FieldLabel>
              <Select value={originalId} onValueChange={setOriginalId}>
                <SelectTrigger id="new-assessment-original" className="w-full">
                  <SelectValue
                    placeholder={
                      originals.data && originals.data.items.length === 0
                        ? "No finalized assessment for this year"
                        : "Choose the assessment"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {(originals.data?.items ?? []).map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.assessmentNumber} · {formatNaira(a.amountPayable)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>
                The tax already assessed is credited, so only the difference is
                charged.
              </FieldDescription>
            </Field>
          ) : null}
          {kind === "BEST_OF_JUDGEMENT" || kind === "JEOPARDY" ? (
            <Field data-invalid={Boolean(basisError)}>
              <FieldLabel htmlFor="new-assessment-basis">Basis</FieldLabel>
              <Textarea
                id="new-assessment-basis"
                rows={3}
                value={basis}
                onChange={(e) => setBasis(e.target.value)}
                aria-invalid={Boolean(basisError)}
              />
              <FieldDescription>
                At least {BASIS_MIN} characters. It prints on the notice.
                Approval takes three levels for this type.
              </FieldDescription>
              {basisError ? <FieldError>{basisError}</FieldError> : null}
            </Field>
          ) : null}
        </FieldGroup>
        {create.isError && !basisError ? (
          <Alert variant="destructive">
            <TriangleAlertIcon aria-hidden />
            <AlertDescription>{errorText(create.error)}</AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          {missing ? (
            <span className="mr-auto self-center text-sm text-muted-foreground">
              {missing}
            </span>
          ) : null}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={Boolean(missing) || create.isPending}
            onClick={() => create.mutate()}
          >
            {create.isPending ? <Spinner data-icon="inline-start" /> : null}
            Create draft
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
