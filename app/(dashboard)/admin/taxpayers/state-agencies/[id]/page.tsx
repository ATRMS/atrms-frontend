import { StateAgencyTaxpayerDetailPage } from "@/features/state-agency-taxpayers/ui/state-agency-taxpayer-detail.page"

type PageProps = {
  params: Promise<{ id: string }>
}

export default async function AdminStateAgencyTaxpayerDetailPage({
  params,
}: PageProps) {
  const { id } = await params

  return <StateAgencyTaxpayerDetailPage taxpayerId={id} />
}
