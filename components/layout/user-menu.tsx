"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  ChevronDownIcon,
  KeyRoundIcon,
  LanguagesIcon,
  LogOutIcon,
} from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { updateLanguage } from "@/features/authentication/actions/session.actions"
import { loadLanguages } from "@/features/authentication/lib/auth-errors"
import { useAuthStore } from "@/features/authentication/store/auth-store"
import type { AuthSessionPayload } from "@/features/authentication/types"
import { queryKeys } from "@/lib/query-keys"
import { cn } from "@/lib/utils"

type SessionUser = AuthSessionPayload["user"]

export function userDisplayName(user: SessionUser | null): string {
  if (!user) return ""
  return (
    user.fullName ||
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.email
  )
}

/**
 * What the person does, under their name: their role (and how many more) and their tax office,
 * e.g. "Registration Supervisor, Ilorin West Office".
 */
export function userRoleLine(user: SessionUser | null): string {
  if (!user) return ""
  const names = [...new Set((user.roleScopes ?? []).map((r) => r.name))]
  const role = names.length
    ? names.length > 1
      ? `${names[0]} +${names.length - 1}`
      : names[0]
    : ""
  return [role, user.taxOffice?.name].filter(Boolean).join(", ")
}

export function initialsOf(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?"
  )
}

/**
 * The person, top right: their name and role beside a navy circle with their initials (white
 * on the phone's navy bar). The menu holds changing the password, the language and signing out.
 */
export function UserMenu() {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const [isPending, startTransition] = useTransition()
  const languages = useQuery({
    queryKey: queryKeys.languages.all,
    queryFn: loadLanguages,
    staleTime: 5 * 60 * 1000,
  })
  const name = userDisplayName(user)
  const roleLine = userRoleLine(user)
  const initials = initialsOf(name)

  function signOut() {
    startTransition(async () => {
      await logout()
      router.replace("/login")
    })
  }

  function chooseLanguage(code: string) {
    startTransition(async () => {
      const result = await updateLanguage(code)
      if (!result.ok) {
        toast.error("Language not changed", {
          description: result.error.message,
        })
      }
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Open the menu for ${name}`}
          className="flex min-h-11 items-center gap-3 rounded-lg px-1 text-left outline-hidden transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring max-md:hover:bg-sidebar-accent"
        >
          <span className="hidden max-w-56 flex-col leading-tight lg:flex">
            <span className="truncate text-sm font-medium text-foreground">
              {name}
            </span>
            {roleLine ? (
              <span className="truncate text-xs text-muted-foreground">
                {roleLine}
              </span>
            ) : null}
          </span>
          <span
            aria-hidden
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-semibold",
              "bg-primary text-primary-foreground max-md:bg-white max-md:text-primary"
            )}
          >
            {initials}
          </span>
          <ChevronDownIcon
            aria-hidden
            className="hidden size-4 text-muted-foreground lg:block"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-64 rounded-lg">
        <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
          <span className="text-sm font-medium">{name}</span>
          <span className="text-xs text-muted-foreground">{user?.email}</span>
          {roleLine ? (
            <span className="text-xs text-muted-foreground">{roleLine}</span>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/change-password">
              <KeyRoundIcon />
              Change password
            </Link>
          </DropdownMenuItem>
          {languages.data?.languages.length ? (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <LanguagesIcon />
                Language
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {languages.data.languages.map((language) => (
                  <DropdownMenuItem
                    key={language.code}
                    disabled={isPending}
                    onSelect={() => chooseLanguage(language.code)}
                  >
                    {language.nativeName}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          ) : null}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={isPending} onSelect={signOut}>
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
