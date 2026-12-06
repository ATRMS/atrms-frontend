import type { Money, Standing } from "@/lib/money"
import type {
  ChargePeriod,
  ParameterUsed,
} from "@/features/tax-calculator/types"

/** One tax type's share of an account's balance. */
export interface TaxTypeBalance {
  taxTypeId: string
  taxTypeCode: string
  taxTypeName: string
  debits: Money
  credits: Money
  balance: Money
  standing: Standing
}

/** `balances` on `GET /taxpayers/{id}/tax-account`; null without `tax-account:read` in the office. */
export interface TaxAccountBalances {
  asOf: string
  debits: Money
  credits: Money
  balance: Money
  standing: Standing
  byTaxType: TaxTypeBalance[]
}

export type LedgerEntryType =
  | "LIABILITY"
  | "PAYMENT"
  | "CREDIT"
  | "OPENING_BALANCE"
  | "REVERSAL"

/** One line of the ledger. A line is never changed: a mistake is undone by a reversal. */
export interface LedgerEntry {
  id: string
  taxTypeId: string
  taxTypeCode: string
  taxTypeName: string
  taxYear: number
  type: LedgerEntryType
  direction: "DEBIT" | "CREDIT"
  amount: Money
  /** Already in the user's language. */
  description: string
  descriptionKey: string
  descriptionArgs: string[]
  appliesToEntryId: string | null
  reversesEntryId: string | null
  reversedByEntryId: string | null
  sourceType: string | null
  sourceId: string | null
  reference: string | null
  effectiveDate: string
  postedAt: string
  runningBalance: Money
}

/** `GET /tax-accounts/{id}/ledger`: oldest first; the running balance counts earlier pages too. */
export interface Ledger {
  taxAccountId: string
  taxpayerId: string
  openingBalance: Money
  closingBalance: Money
  entries: LedgerEntry[]
}

export interface LedgerFilters {
  taxTypeId?: string
  year?: number
  from?: string
  to?: string
}

/** One amount still owed, with the late-payment charges worked out to `asOf` (TASK-F906). */
export interface ArrearLine {
  entryId: string
  type: LedgerEntryType
  taxTypeId: string
  taxTypeCode: string
  taxTypeName: string
  taxYear: number
  sourceType: string | null
  sourceId: string | null
  reference: string | null
  dueDate: string
  amountDue: Money
  paid: Money
  /** Positive: what is still owed. */
  balance: Money
  overdue: boolean
  daysOverdue: number
  penaltyRate: string | null
  penalty: Money | null
  interestPeriods: ChargePeriod[]
  interest: Money | null
  total: Money
}

export interface Arrears {
  taxAccountId: string
  taxpayerId: string
  asOf: string
  lines: ArrearLine[]
  balance: Money
  overdueBalance: Money
  penalty: Money | null
  interest: Money | null
  total: Money
  /** The parameter with no approved value, when charges couldn't be worked out ("MPR"). */
  chargesUnavailable: string | null
  parameters: ParameterUsed[]
}

/** A statement of account: a PDF kept as a numbered version, never changed (TASK-F907). */
export interface StatementDocument {
  id: string
  kind: "STATEMENT_OF_ACCOUNT"
  ownerType: "TAX_ACCOUNT"
  ownerId: string
  version: number
  fileName: string
  verificationCode: string
  language: string
  details: {
    from: string
    to: string
    entries: number
    taxTypeId: string | null
    /** A plain decimal string here, not a money object. */
    closingBalance: string
    openingBalance: string
  }
  checksum: string
  createdBy: string
  createdAt: string
  downloadPath: string
}

export interface StatementRequest {
  from: string
  to: string
  taxTypeId?: string
}

/** One row of `GET /tax-accounts` (TASK-F908). */
export interface TaxAccountRow {
  id: string
  taxpayerId: string
  taxId: string
  category: "INDIVIDUAL" | "CORPORATE" | "STATE_AGENCY"
  taxpayerName: string
  taxOfficeId: string | null
  openedAt: string
  status: string
  debits: Money
  credits: Money
  balance: Money
  standing: Standing
}

/** `GET /tax-accounts`: `data` is an object with the totals of every account the filter matches. */
export interface TaxAccountList {
  asOf: string
  count: number
  debits: Money
  credits: Money
  balance: Money
  standing: Standing
  accounts: TaxAccountRow[]
}

export interface TaxAccountListParams {
  page: number
  size: number
  category?: TaxAccountRow["category"]
  taxOfficeId?: string
  asOf?: string
}

export type OpeningBalanceStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "RETURNED"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"

/** Arrears from the old system, entered by one officer and approved by another (TASK-F909). */
export interface OpeningBalance {
  id: string
  taxAccountId: string
  taxTypeId: string
  taxTypeCode: string
  taxYear: number
  amount: Money
  effectiveDate: string
  legacyReference: string
  evidenceAttachmentId: string | null
  status: OpeningBalanceStatus
  instanceId: string | null
  ledgerEntryId: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface OpeningBalanceRequest {
  taxTypeId: string
  taxYear: number
  amount: string
  effectiveDate: string
  legacyReference: string
  evidenceAttachmentId?: string
}

/** A file attached to a record (`POST /attachments`); the scan runs after the upload. */
export interface Attachment {
  id: string
  ownerType: string
  ownerId: string
  documentType: string
  fileName: string
  contentType: string
  sizeBytes: number
  scanStatus: "PENDING" | "CLEAN" | "INFECTED" | string
  uploadedBy: string
  uploadedAt: string
}

/** `GET /attachments/{id}`: a short-lived link to the file. */
export interface AttachmentDownload {
  attachment: Attachment
  downloadUrl: string
  expiresAt: string
}
