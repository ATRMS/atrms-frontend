/**
 * Permission strings from the auth API / JWT `permissions` claim (`resource:action`).
 * Sync with `GET …/permissions` (or equivalent) — order follows backend modules.
 */
export const PermissionCodes = {
  attachmentRead: "attachment:read",
  attachmentUpload: "attachment:upload",
  auditExport: "audit:export",
  auditRead: "audit:read",
  masterDataRead: "master-data:read",
  masterDataWrite: "master-data:write",
  masterDataApprove: "master-data:approve",
  masterDataSignOff: "master-data:sign-off",
  reportExport: "report:export",
  reportGenerate: "report:generate",
  reportRead: "report:read",
  roleCreate: "role:create",
  roleDelete: "role:delete",
  roleRead: "role:read",
  roleUpdate: "role:update",

  systemRead: "system:read",
  taxCalculate: "tax:calculate",
  taxAccountApprove: "tax-account:approve",
  returnRead: "return:read",
  returnFile: "return:file",
  returnFinalize: "return:finalize",
  assessmentRead: "assessment:read",
  assessmentCreate: "assessment:create",
  assessmentReview: "assessment:review",
  assessmentApprove: "assessment:approve",
  assessmentApproveSpecial: "assessment:approve-special",
  objectionRead: "objection:read",
  objectionCreate: "objection:create",
  objectionReview: "objection:review",
  objectionDecide: "objection:decide",
  taxAccountOpeningBalance: "tax-account:opening-balance",
  taxAccountRead: "tax-account:read",
  systemWrite: "system:write",
  taxpayerApproveRegistration: "taxpayer:approve-registration",
  taxpayerChangeIdentity: "taxpayer:change-identity",
  taxpayerChangeStatus: "taxpayer:change-status",
  taxpayerCreate: "taxpayer:create",
  taxpayerRead: "taxpayer:read",
  taxpayerUpdate: "taxpayer:update",

  userAssignRole: "user:assign-role",
  userCreate: "user:create",
  userDelete: "user:delete",
  userRead: "user:read",
  userResetPassword: "user:reset-password",
  userUpdate: "user:update",
  workflowInbox: "workflow:inbox",
  workflowRead: "workflow:read",
  workflowConfigure: "workflow:configure",
} as const

export type PermissionCode =
  (typeof PermissionCodes)[keyof typeof PermissionCodes]

export const ALL_PERMISSION_CODES = Object.values(
  PermissionCodes
) as PermissionCode[]
