export interface ProfessionListItem {
  id: string
  code: string
  name: string
  isActive: boolean
}

export type ProfessionWritePayload = {
  /** Left out when adding: the server generates it. */
  code?: string
  name: string
}
