import type { WorkflowAction } from "@/features/workflow/types"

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
