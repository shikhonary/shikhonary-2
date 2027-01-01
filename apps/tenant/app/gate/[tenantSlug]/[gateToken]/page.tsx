import { GateScannerView } from "@/modules/attendance/gate-scanner-view"

export default async function GateScannerPage({
  params,
}: {
  params: Promise<{ tenantSlug: string; gateToken: string }>
}) {
  const { tenantSlug, gateToken } = await params
  return <GateScannerView tenantSlug={tenantSlug} gateToken={gateToken} />
}
