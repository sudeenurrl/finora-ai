import type { FinancialPriority } from '../types/profile'

export const FINANCIAL_PRIORITY_OPTIONS: Array<{
  id: FinancialPriority
  label: string
  description: string
}> = [
  {
    id: 'emergency-fund',
    label: 'Build an emergency fund',
    description: 'Create a little more breathing room.',
  },
  {
    id: 'pay-off-debt',
    label: 'Pay off debt',
    description: 'Make steady progress on what you owe.',
  },
  {
    id: 'save-for-purchase',
    label: 'Save for a purchase',
    description: 'Plan toward something meaningful.',
  },
  {
    id: 'control-spending',
    label: 'Control spending',
    description: 'Bring more intention to everyday spending.',
  },
  {
    id: 'grow-savings',
    label: 'Grow my savings',
    description: 'Build your savings over time.',
  },
]
