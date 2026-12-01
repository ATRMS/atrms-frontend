import { OpenTaxpayerPage } from "@/features/taxpayers/ui/open-taxpayer.page"

type PageProps = {
  params: Promise<{ id: string }>
}

/** Opens a taxpayer by id, whatever its category (inbox rows, lookups). */
export default async function AdminOpenTaxpayerPage({ params }: PageProps) {
  const { id } = await params
  return <OpenTaxpayerPage id={id} />
}
