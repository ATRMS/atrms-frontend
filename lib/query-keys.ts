import type { ApiListParams } from "@/types/api"

/**
 * Hierarchical TanStack Query keys — factories keep prefixes stable so partial
 * invalidation matches intent (`admin.all` vs `users.lists()`, etc.).
 *
 * @see https://tanstack.com/query/latest/docs/framework/react/guides/query-keys
 */
export const queryKeys = {
  admin: {
    all: ["admin"] as const,
    /**
     * Small reference lists for admin selects (filters, forms).
     * Add segments as master-data dropdowns grow.
     */
    referenceSelectOptions: {
      all: () => [...queryKeys.admin.all, "reference-select-options"] as const,
      roles: () =>
        [...queryKeys.admin.referenceSelectOptions.all(), "roles"] as const,
    },
  },

  masterData: {
    all: ["master-data"] as const,
    resourceRoot: (resource: string) =>
      [...queryKeys.masterData.all, resource] as const,
    resourceLists: (resource: string) =>
      [...queryKeys.masterData.resourceRoot(resource), "list"] as const,
    resourceDetail: (resource: string, id: string) =>
      [...queryKeys.masterData.resourceRoot(resource), "detail", id] as const,
    lookups: (types: readonly string[]) =>
      [...queryKeys.masterData.all, "lookups", ...types] as const,
    businessLinesRoot: () =>
      [...queryKeys.masterData.all, "business-lines"] as const,
    businessLinesLists: () =>
      [...queryKeys.masterData.businessLinesRoot(), "list"] as const,
    businessLinesRef: () =>
      [...queryKeys.masterData.businessLinesRoot(), "ref"] as const,
    taxTypesRoot: () => [...queryKeys.masterData.all, "tax-types"] as const,
    taxTypesLists: () =>
      [...queryKeys.masterData.taxTypesRoot(), "list"] as const,
    /** Reference list for resolving tax type labels (includes inactive rows). */
    taxTypesRef: () => [...queryKeys.masterData.taxTypesRoot(), "ref"] as const,
    regionsRoot: () => [...queryKeys.masterData.all, "regions"] as const,
    regionsLists: () =>
      [...queryKeys.masterData.regionsRoot(), "list"] as const,
    regionsRef: () => [...queryKeys.masterData.regionsRoot(), "ref"] as const,
    taxOfficesRoot: () => [...queryKeys.masterData.all, "tax-offices"] as const,
    taxOfficesLists: () =>
      [...queryKeys.masterData.taxOfficesRoot(), "list"] as const,
    taxOfficesRef: () =>
      [...queryKeys.masterData.taxOfficesRoot(), "ref"] as const,
    taxOfficesActiveRef: () =>
      [...queryKeys.masterData.taxOfficesRoot(), "ref-active"] as const,
    revenueTargetsRoot: () =>
      [...queryKeys.masterData.all, "revenue-targets"] as const,
    revenueTargetsLists: () =>
      [...queryKeys.masterData.revenueTargetsRoot(), "list"] as const,
    currenciesRoot: () => [...queryKeys.masterData.all, "currencies"] as const,
    currenciesLists: () =>
      [...queryKeys.masterData.currenciesRoot(), "list"] as const,
    currenciesRef: () =>
      [...queryKeys.masterData.currenciesRoot(), "ref"] as const,
    taxTypesActiveRef: () =>
      [...queryKeys.masterData.taxTypesRoot(), "ref-active"] as const,
    bankAccountsRoot: () =>
      [...queryKeys.masterData.all, "bank-accounts"] as const,
    bankAccountsLists: () =>
      [...queryKeys.masterData.bankAccountsRoot(), "list"] as const,
    professionsRoot: () =>
      [...queryKeys.masterData.all, "professions"] as const,
    professionsLists: () =>
      [...queryKeys.masterData.professionsRoot(), "list"] as const,
    /** Active professions only (dropdowns, taxpayer profiles). */
    professionsActiveRef: () =>
      [...queryKeys.masterData.professionsRoot(), "ref-active"] as const,
  },

  roles: {
    all: ["roles"] as const,
    list: () => [...queryKeys.roles.all, "list"] as const,
    permissions: (roleId: string) =>
      [...queryKeys.roles.all, "permissions", roleId] as const,
  },

  permissions: {
    catalog: () => ["permissions", "catalog"] as const,
  },

  taxpayers: {
    all: ["taxpayers"] as const,
    /** Every taxpayer list, all categories; invalidate after any taxpayer write. */
    lists: () => [...queryKeys.taxpayers.all, "list"] as const,
    lookup: (taxId: string) =>
      [...queryKeys.taxpayers.all, "lookup", taxId] as const,
    /** Prefix for everything about one taxpayer. */
    detail: (id: string) => [...queryKeys.taxpayers.all, "detail", id] as const,
    record: (id: string) =>
      [...queryKeys.taxpayers.detail(id), "record"] as const,
    summary: (id: string) =>
      [...queryKeys.taxpayers.detail(id), "summary"] as const,
    statusHistory: (id: string) =>
      [...queryKeys.taxpayers.detail(id), "status-history"] as const,
    taxAccount: (id: string) =>
      [...queryKeys.taxpayers.detail(id), "tax-account"] as const,
    duplicateOverrides: (id: string) =>
      [...queryKeys.taxpayers.detail(id), "duplicate-overrides"] as const,
    history: (id: string) =>
      [...queryKeys.taxpayers.detail(id), "history"] as const,
    employees: (taxId: string) =>
      [...queryKeys.taxpayers.all, "employees", taxId] as const,
  },

  /** The calculator's answers are mutations; only the due dates are a query (TASK-F904). */
  tax: {
    all: ["tax"] as const,
    dueDates: (year: number) =>
      [...queryKeys.tax.all, "due-dates", year] as const,
  },

  taxAccounts: {
    all: ["tax-accounts"] as const,
    list: (params: ApiListParams) =>
      [...queryKeys.taxAccounts.all, "list", params] as const,
    /** Prefix for everything about one Tax Account. */
    account: (id: string) =>
      [...queryKeys.taxAccounts.all, "account", id] as const,
    ledger: (id: string, params: ApiListParams) =>
      [...queryKeys.taxAccounts.account(id), "ledger", params] as const,
    arrears: (id: string, asOf: string | undefined) =>
      [
        ...queryKeys.taxAccounts.account(id),
        "arrears",
        asOf ?? "today",
      ] as const,
    statements: (id: string) =>
      [...queryKeys.taxAccounts.account(id), "statements"] as const,
    openingBalances: (id: string) =>
      [...queryKeys.taxAccounts.account(id), "opening-balances"] as const,
    openingBalance: (id: string) =>
      [...queryKeys.taxAccounts.all, "opening-balance", id] as const,
  },

  system: {
    all: ["system"] as const,
    settings: () => [...queryKeys.system.all, "settings"] as const,
  },

  returns: {
    all: ["returns"] as const,
    list: (params: object) =>
      [...queryKeys.returns.all, "list", params] as const,
    one: (id: string) => [...queryKeys.returns.all, "one", id] as const,
  },

  assessments: {
    all: ["assessments"] as const,
    list: (params: object) =>
      [...queryKeys.assessments.all, "list", params] as const,
    one: (id: string) => [...queryKeys.assessments.all, "one", id] as const,
    notice: (id: string) =>
      [...queryKeys.assessments.all, "notice", id] as const,
  },

  objections: {
    all: ["objections"] as const,
    list: (params: object) =>
      [...queryKeys.objections.all, "list", params] as const,
    one: (id: string) => [...queryKeys.objections.all, "one", id] as const,
  },

  workflow: {
    all: ["workflow"] as const,
    inbox: () => [...queryKeys.workflow.all, "inbox"] as const,
    instance: (id: string) =>
      [...queryKeys.workflow.all, "instance", id] as const,
  },

  languages: {
    all: ["languages"] as const,
  },

  reports: {
    all: ["reports"] as const,
    available: () => [...queryKeys.reports.all, "available"] as const,
  },

  notificationTemplates: {
    all: ["notification-templates"] as const,
    lists: (channel?: string) =>
      [
        ...queryKeys.notificationTemplates.all,
        "list",
        channel ?? "all",
      ] as const,
    detail: (id: string) =>
      [...queryKeys.notificationTemplates.all, "detail", id] as const,
  },

  auditLogs: {
    all: ["audit-logs"] as const,
    lists: (params: unknown) =>
      [...queryKeys.auditLogs.all, "list", params] as const,
    detail: (id: string) => [...queryKeys.auditLogs.all, "detail", id] as const,
  },

  users: {
    /** Every query scoped under users (broad invalidation). */
    all: ["users"] as const,

    /** All paginated user lists; `DataTable` appends `listParams` after this prefix. */
    lists: () => [...queryKeys.users.all, "list"] as const,

    /** One cached users list for a given API param object. */
    list: (params: ApiListParams) =>
      [...queryKeys.users.lists(), params] as const,

    detail: (id: string) => [...queryKeys.users.all, "detail", id] as const,

    transfers: (id: string) =>
      [...queryKeys.users.all, "transfers", id] as const,
  },
} as const
