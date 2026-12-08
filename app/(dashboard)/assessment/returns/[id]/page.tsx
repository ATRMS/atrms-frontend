import { ReturnPage } from "@/features/returns/ui/return.page"

type PageProps = {
  params: Promise<{ id: string }>
}

/** A return by its id, or `new` to capture one (TASK-F1002). */
export default async function ReturnRoute({ params }: PageProps) {
  const { id } = await params
  return <ReturnPage id={id} />
}
