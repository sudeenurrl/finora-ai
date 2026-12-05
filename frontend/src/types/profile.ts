export const FINANCIAL_PRIORITIES = [
  'emergency-fund',
  'pay-off-debt',
  'save-for-purchase',
  'control-spending',
  'grow-savings',
] as const

export type FinancialPriority = (typeof FINANCIAL_PRIORITIES)[number]

export interface PersonalProfile {
  firstName: string
  priorities: FinancialPriority[]
}
