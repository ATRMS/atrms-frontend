import type { ReactNode } from "react"

/** The form on the left and the result on the right; one column on a phone, the result below. */
export function CalculatorLayout({
  form,
  result,
}: {
  form: ReactNode
  result: ReactNode
}) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
      <div className="min-w-0">{form}</div>
      <div aria-live="polite" className="flex min-w-0 flex-col gap-4">
        {result}
      </div>
    </div>
  )
}
