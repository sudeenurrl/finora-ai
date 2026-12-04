export type PayFrequency = 'weekly' | 'biweekly' | 'semimonthly' | 'monthly'

export type AllocationCategory =
  | 'bills'
  | 'groceries'
  | 'transportation'
  | 'personal'
  | 'savings'
  | 'debt'
  | 'other'
  | 'custom'

export type FinancialView = 'weekly' | 'monthly'

export interface BudgetAllocation {
  id: string
  category: AllocationCategory
  name: string
  amountCents: number
}

export interface PaycheckPlan {
  id: string
  takeHomeCents: number
  payday: string
  frequency: PayFrequency
  allocations: BudgetAllocation[]
}

export interface PayPeriod {
  payday: string
  startDate: string
  endDate: string
  frequency: PayFrequency
}

export interface PaycheckSummary {
  totalIncomeCents: number
  totalAllocatedCents: number
  remainingCents: number
  plannedSavingsCents: number
  savingsPercentage: number
  isOverAllocated: boolean
  overAllocatedCents: number
}
