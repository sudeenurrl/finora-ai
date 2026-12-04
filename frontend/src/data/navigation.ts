import {
  Activity,
  ArrowLeftRight,
  Bot,
  ChartNoAxesCombined,
  CircleDollarSign,
  Compass,
  CreditCard,
  HandCoins,
  Settings,
} from 'lucide-react'
import type { NavigationItem, PageId } from '../types/finance'

export const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    description: 'Your financial snapshot, all in one place.',
    icon: Compass,
  },
  {
    id: 'paycheck-planner',
    label: 'Paycheck Planner',
    description: 'Plan each paycheck before it arrives.',
    icon: HandCoins,
  },
  {
    id: 'transactions',
    label: 'Transactions',
    description: 'A clear view of money moving in and out.',
    icon: ArrowLeftRight,
  },
  {
    id: 'accounts',
    label: 'Accounts',
    description: 'Your accounts, together in one view.',
    icon: CreditCard,
  },
  {
    id: 'budgets',
    label: 'Budgets',
    description: 'Thoughtful spending plans are on the way.',
    icon: CircleDollarSign,
  },
  {
    id: 'goals',
    label: 'Savings Goals',
    description: 'Make your next milestone feel closer.',
    icon: Activity,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    description: 'Meaningful patterns from your money.',
    icon: ChartNoAxesCombined,
  },
  {
    id: 'copilot',
    label: 'AI Copilot',
    description: 'Your personal finance copilot is in the making.',
    icon: Bot,
  },
  {
    id: 'settings',
    label: 'Settings',
    description: 'Make Finora feel like yours.',
    icon: Settings,
  },
]

export const isPageId = (value: string): value is PageId =>
  NAVIGATION_ITEMS.some((item) => item.id === value)
