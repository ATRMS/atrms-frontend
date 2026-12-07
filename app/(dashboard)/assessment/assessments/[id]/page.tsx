import { AssessmentPage } from "@/features/assessments/ui/assessment.page"

type PageProps = {
  params: Promise<{ id: string }>
}

export default async function AssessmentRoute({ params }: PageProps) {
  const { id } = await params
  return <AssessmentPage id={id} />
}
