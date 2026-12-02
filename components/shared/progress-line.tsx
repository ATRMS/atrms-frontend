import { cn } from "@/lib/utils"

/**
 * The thin teal line that runs while something already on screen refreshes (a list changing page,
 * a tab updating). A first load uses a skeleton instead. Still when reduced motion is asked for.
 */
export function ProgressLine({
  active,
  label = "Updating",
  className,
}: {
  active: boolean
  label?: string
  className?: string
}) {
  return (
    <div
      role={active ? "progressbar" : undefined}
      aria-label={active ? label : undefined}
      aria-hidden={!active}
      className={cn(
        "atlas-progress relative h-0.5 overflow-hidden rounded-full",
        className
      )}
    >
      {active ? <i /> : null}
    </div>
  )
}
