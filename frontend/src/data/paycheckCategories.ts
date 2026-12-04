import type { AllocationCategory, BudgetAllocation } from '../types/paycheck'

export const DEFAULT_ALLOCATION_CATEGORIES: Array<{
  category: Exclude<AllocationCategory, 'custom'>
  name: string
}> = [
  { category: 'bills', name: 'Bills & essentials' },
  { category: 'groceries', name: 'Groceries' },
  { category: 'transportation', name: 'Transportation' },
  { category: 'personal', name: 'Personal spending' },
  { category: 'savings', name: 'Savings' },
  { category: 'debt', name: 'Debt payments' },
  { category: 'other', name: 'Other expenses' },
]

export function createDefaultAllocations(): BudgetAllocation[] {
  return DEFAULT_ALLOCATION_CATEGORIES.map(({ category, name }) => ({
    id: `default-${category}`,
    category,
    name,
    amountCents: 0,
  }))
}
