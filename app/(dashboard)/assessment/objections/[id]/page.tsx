import { ObjectionPage } from "@/features/objections/ui/objection.page"

type PageProps = {
  params: Promise<{ id: string }>
}

export default async function ObjectionRoute({ params }: PageProps) {
  const { id } = await params
  return <ObjectionPage id={id} />
}
