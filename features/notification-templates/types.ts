export type NotificationChannel = "SMS" | "EMAIL"

export type NotificationTemplateListItem = {
  id: string
  code: string
  channel: NotificationChannel
  subject: string | null
  body: string
  availableVariables: string[]
  /** The language of this version; one template per code and language (Epic 06I). */
  locale: string
  isSystem: boolean
  isActive: boolean
}

export type CreateNotificationTemplatePayload = {
  code: string
  channel: NotificationChannel
  subject?: string | null
  body: string
  availableVariables: string[]
  /** English when left out. */
  locale?: string
}

export type UpdateNotificationTemplatePayload = {
  subject?: string | null
  body: string
  isActive?: boolean
}

export type PatchNotificationTemplateStatusPayload = {
  isActive: boolean
}

export type NotificationTemplatePreviewPayload = {
  subject?: string | null
  body: string
}

export type NotificationTemplatePreviewResult = {
  rendered: string
}
