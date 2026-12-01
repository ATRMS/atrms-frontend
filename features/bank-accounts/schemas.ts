import { z } from "zod"

import { uuidSchema } from "@/lib/schemas/common"

export const bankAccountCreateSchema = z.object({
  accountNumber: z.string().min(1, "Enter the account number").trim(),
  accountName: z.string().min(1, "Enter the account name").trim(),
  bankName: z.string().min(1, "Enter the bank name").trim(),
  bankCode: z.string().min(1, "Enter the bank code").trim(),
  taxTypeId: z.string().uuid("Choose a tax type"),
  currencyId: z.string().uuid("Choose a currency"),
  revenueHeadId: z.union([z.literal(""), uuidSchema]).optional(),
})

export type BankAccountCreateFormValues = z.infer<
  typeof bankAccountCreateSchema
>

export const bankAccountUpdateSchema = z.object({
  accountNumber: z.string().min(1, "Enter the account number").trim(),
  accountName: z.string().min(1, "Enter the account name").trim(),
  bankName: z.string().min(1, "Enter the bank name").trim(),
  bankCode: z.string().min(1, "Enter the bank code").trim(),
  taxTypeId: z.string().uuid("Choose a tax type"),
  currencyId: z.string().uuid("Choose a currency"),
  revenueHeadId: z.union([z.literal(""), uuidSchema]).optional(),
})

export type BankAccountUpdateFormValues = z.infer<
  typeof bankAccountUpdateSchema
>
