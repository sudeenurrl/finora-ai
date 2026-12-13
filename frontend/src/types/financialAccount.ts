export const FINANCIAL_ACCOUNT_TYPES = [
  'checking',
  'savings',
  'cash',
  'credit-card',
  'investment',
] as const

export type FinancialAccountType = (typeof FINANCIAL_ACCOUNT_TYPES)[number]

export interface FinancialAccountInput {
  name: string
  type: FinancialAccountType
  balanceCents: number
}

export interface FinancialAccount extends FinancialAccountInput {
  id: string
  createdAt: string
  updatedAt: string
}
