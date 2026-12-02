import type { ReactNode } from "react"

import { fetchPublicBrandingOnServer } from "@/features/authority-profile/api/public-branding"
import { AuthShell } from "@/features/authentication/ui/auth-shell"

/** Every signed-out screen shares the frame with the Atlas logo and the state's identity. */
export default async function AuthLayout({
  children,
}: {
  children: ReactNode
}) {
  const branding = await fetchPublicBrandingOnServer()
  return <AuthShell branding={branding}>{children}</AuthShell>
}
