import { LoginPage } from "@/features/authentication/ui/login.page"

export default async function LoginRoutePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; passwordChanged?: string }>
}) {
  const { next, passwordChanged } = await searchParams
  return <LoginPage next={next} passwordChanged={passwordChanged === "1"} />
}
