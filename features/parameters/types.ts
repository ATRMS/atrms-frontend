import type { VersionStatus } from "@/features/workflow/types"
export type ValueType =
  | "AMOUNT"
  | "RATE"
  | "DAYS"
  | "DAY_OF_MONTH"
  | "DAY_OF_YEAR"
  | "BANDS"
  /** A rule a state switches on or off, such as OPENING_BALANCE_CHARGES (TASK-F911). */
  | "YES_NO"
export type Band = { upTo: string | null; rate: string }
export type ParameterValue = string | number | boolean | Band[]
export interface ParameterVersion {
  code: string
  version: number
  value: ParameterValue
  effectiveFrom: string
  effectiveTo: string | null
  sourceReference: string | null
  status: VersionStatus
  proposedBy: string | null
  instanceId: string | null
}
export interface Parameter {
  code: string
  name: string
  description: string
  valueType: ValueType
  requiredFor: string[]
  inForce: ParameterVersion | null
}
