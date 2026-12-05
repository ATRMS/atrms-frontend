import type { WorkflowAction } from "@/features/workflow/types"

/**
 * What to say once a proposal is saved. A new one goes for approval straight away; an edited
 * returned one is only saved, and goes back when the proposer presses Submit again.
 */
export function proposalSavedMessage(
  kind: string,
  editedReturned: boolean
): string {
  return editedReturned
    ? "Changes saved. Press Submit again to send it for approval."
    : `${kind} proposal submitted.`
}

/** What to tell the person once their approval step went through. */
export function workflowActionMessage(action: WorkflowAction): string {
  switch (action) {
    case "finalize":
      return "Approved. It applies from its effective date."
    case "return":
      return "Returned to the proposer with your remarks."
    case "reject":
      return "Rejected."
    case "submit":
      return "Submitted. Another approver has to approve it."
  }
}
