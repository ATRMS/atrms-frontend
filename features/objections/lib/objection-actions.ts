import type { Objection, Recommendation } from "@/features/objections/types"

export type Can = { create: boolean; review: boolean; decide: boolean }

/** What the person looking at an objection may do with it (TASK-F1010 to F1012). */
export function objectionActions(
  o: Pick<Objection, "status" | "intakeBy" | "reviewOfficerId">,
  userId: string | undefined,
  can: Can
) {
  const isIntake = Boolean(userId && o.intakeBy === userId)
  const takenByOther =
    o.status === "UNDER_REVIEW" &&
    Boolean(o.reviewOfficerId) &&
    o.reviewOfficerId !== userId
  const reviewing =
    !isIntake &&
    can.review &&
    !takenByOther &&
    (o.status === "RECEIVED" || o.status === "UNDER_REVIEW")
  return {
    isIntake,
    takenByOther,
    pickUp: reviewing && o.status === "RECEIVED",
    recommend: reviewing,
    resubmit: isIntake && can.create && o.status === "RETURNED",
    attach: isIntake && can.create && o.status === "RETURNED",
    withdraw:
      isIntake &&
      can.create &&
      (o.status === "RECEIVED" || o.status === "RETURNED"),
    decide: !isIntake && can.decide && o.status === "RECOMMENDED",
  }
}

/** What deciding will do, said before the Approving Officer does it (TASK-F1012). */
export function decisionEffect(
  recommendation: Recommendation,
  assessment: { number: string; amount: string; dueDate: string | null }
): string {
  switch (recommendation) {
    case "UPHOLD":
      return `Deciding withdraws assessment ${assessment.number} and reverses its ${assessment.amount} charge. The taxpayer gets the decision letter.`
    case "REVISE":
      return `Deciding drafts a revised assessment for the office's queue, a copy of ${assessment.number}. When it is finalized it replaces ${assessment.number}: its charge is reversed, the revised one is posted, and the taxpayer gets the decision letter with the revised notice.`
    case "DISMISS":
      return `The assessment stands${assessment.dueDate ? ` and stays due by ${assessment.dueDate}` : ""}. The decision letter tells the taxpayer of the right to appeal.`
  }
}

export const RECOMMENDATIONS: {
  value: Recommendation
  title: string
  description: string
}[] = [
  {
    value: "UPHOLD",
    title: "Uphold",
    description:
      "The objection succeeds in full: the assessment is withdrawn and its charge reversed.",
  },
  {
    value: "REVISE",
    title: "Revise",
    description: "It succeeds in part: a revised assessment replaces this one.",
  },
  { value: "DISMISS", title: "Dismiss", description: "The assessment stands." },
]
