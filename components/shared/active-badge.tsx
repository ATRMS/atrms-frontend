import { CircleCheckIcon, CircleMinusIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"

/** Whether a record can be chosen for new entries: a word and an icon, never colour alone. */
export function ActiveBadge({ active }: { active: boolean }) {
  return active ? (
    <Badge variant="success">
      <CircleCheckIcon data-icon="inline-start" />
      Active
    </Badge>
  ) : (
    <Badge variant="outline">
      <CircleMinusIcon data-icon="inline-start" />
      Inactive
    </Badge>
  )
}
