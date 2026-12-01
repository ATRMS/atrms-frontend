import { OpenTaxpayerByTaxIdPage } from "@/features/taxpayers/ui/open-taxpayer.page"

type PageProps = {
  params: Promise<{ taxId: string }>
}

/** Opens a taxpayer by Tax ID, through the lookup (employers, employees). */
export default async function AdminOpenTaxpayerByTaxIdPage({
  params,
}: PageProps) {
  const { taxId } = await params
  return <OpenTaxpayerByTaxIdPage taxId={decodeURIComponent(taxId)} />
}
