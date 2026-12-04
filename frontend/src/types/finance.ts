import type { LucideIcon } from 'lucide-react'

export type Theme = 'dark' | 'light'

export type PageId =
  | 'overview'
  | 'transactions'
  | 'accounts'
  | 'budgets'
  | 'goals'
  | 'analytics'
  | 'paycheck-planner'
  | 'copilot'
  | 'settings'

export type FinancialMode = 'demo' | 'personal'

export type TransactionKind = 'income' | 'expense'

export interface NavigationItem {
  id: PageId
  label: string
  description: string
  icon: LucideIcon
}

export interface Account {
  id: string
  name: string
  institution: string
  balance: number
  type: string
  accent: string
}

export interface Transaction {
  id: string
  merchant: string
  category: string
  date: string
  amount: number
  kind: TransactionKind
  account: string
}

export interface MonthlyFlow {
  month: string
  income: number
  expenses: number
}

export interface SavingsGoal {
  id: string
  name: string
  saved: number
  target: number
  dueLabel: string
  accent: string
}
