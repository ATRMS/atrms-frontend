/** Labels for the route segments, in sentence case. */
const LABELS: Record<string, string> = {
  approvals: "Approvals",
  accounts: "Tax Accounts",
  assessments: "Assessments",
  "audit-logs": "Audit trail",
  "authority-profile": "Authority profile",
  "bank-accounts": "Bank accounts",
  "business-lines": "Business lines",
  calculator: "Tax calculator",
  "change-password": "Change password",
  corporates: "Corporate taxpayers",
  currencies: "Currencies",
  dashboard: "Dashboard",
  events: "Events and notifications",
  "go-live": "Go-live check",
  individuals: "Individual taxpayers",
  "legal-citations": "Legal citations",
  lgas: "LGAs",
  "notification-templates": "Notification templates",
  "number-formats": "Number formats",
  objections: "Objections",
  parameters: "Statutory parameters",
  "payment-channels": "Payment channels",
  permissions: "Permissions",
  professions: "Professions",
  regions: "Regions",
  registrations: "Registrations",
  "report-registry": "Report registry",
  reports: "Reports",
  "revenue-heads": "Revenue heads",
  "revenue-targets": "Revenue targets",
  returns: "Returns",
  roles: "Roles",
  sectors: "Sectors",
  settings: "Global settings",
  "state-agencies": "State Agencies",
  "tax-offices": "Tax offices",
  "tax-types": "Tax types",
  taxpayers: "Taxpayers",
  users: "Users",
}

/** Segments that are only part of an address, with no page of their own to go back to. */
const HIDDEN = new Set([
  "admin",
  "open",
  "tax-id",
  "tax",
  // /assessment/returns, /assessment/assessments, /assessment/objections: the group has no page.
  "assessment",
  // /tax/opening-balances/{id} is reached from Approvals; there is no list page to go back to.
  "opening-balances",
])

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type Crumb = { href: string; label: string }

/**
 * The breadcrumb for an address. A record's ID shows as "Details" (the page's own heading names
 * the record); a readable code (PIT_BANDS, a Tax ID) is kept as it is.
 */
export function breadcrumbsFor(pathname: string): Crumb[] {
  const segments = pathname.split("/").filter(Boolean)
  const crumbs: Crumb[] = []
  segments.forEach((segment, index) => {
    if (HIDDEN.has(segment)) return
    const href = `/${segments.slice(0, index + 1).join("/")}`
    const decoded = decodeURIComponent(segment)
    const label =
      LABELS[segment] ??
      (UUID.test(decoded)
        ? "Details"
        : /^[a-z]+(-[a-z]+)*$/.test(decoded)
          ? decoded.charAt(0).toUpperCase() +
            decoded.slice(1).replaceAll("-", " ")
          : decoded)
    crumbs.push({ href, label })
  })
  return crumbs
}
