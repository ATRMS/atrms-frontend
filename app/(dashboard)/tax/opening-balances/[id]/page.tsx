import { OpeningBalanceReviewPage } from "@/features/tax-accounts/ui/opening-balance-review.page"

type PageProps = {
  params: Promise<{ id: string }>
}

export default async function OpeningBalanceRoute({ params }: PageProps) {
  const { id } = await params
  return <OpeningBalanceReviewPage id={id} />
}
