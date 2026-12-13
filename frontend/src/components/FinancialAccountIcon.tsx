import {
  Banknote,
  ChartNoAxesCombined,
  CreditCard,
  Landmark,
  PiggyBank,
} from 'lucide-react'
import type { FinancialAccountType } from '../types/financialAccount'

interface FinancialAccountIconProps {
  type: FinancialAccountType
  size?: number
}

export function FinancialAccountIcon({
  type,
  size = 18,
}: FinancialAccountIconProps) {
  const Icon = {
    checking: Landmark,
    savings: PiggyBank,
    cash: Banknote,
    'credit-card': CreditCard,
    investment: ChartNoAxesCombined,
  }[type]

  return (
    <span className={`account-icon account-icon-financial account-icon-${type}`}>
      <Icon size={size} aria-hidden="true" />
    </span>
  )
}
