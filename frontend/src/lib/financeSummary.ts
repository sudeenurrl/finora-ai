import { DEMO_ACCOUNTS, DEMO_TRANSACTIONS } from '../data/demoFinance'
import type { Transaction } from '../types/finance'

export const getFinancialSummary = (transactions: Transaction[]) => {
  const income = transactions
    .filter((transaction) => transaction.kind === 'income')
    .reduce((total, transaction) => total + transaction.amount, 0)
  const expenses = transactions
    .filter((transaction) => transaction.kind === 'expense')
    .reduce((total, transaction) => total + transaction.amount, 0)

  return {
    balance: DEMO_ACCOUNTS.reduce((total, account) => total + account.balance, 0),
    income,
    expenses,
    savings: income - expenses,
    savingsRate: income === 0 ? 0 : ((income - expenses) / income) * 100,
  }
}

export const getSpendingBreakdown = (transactions: Transaction[]) => {
  const totals = transactions
    .filter((transaction) => transaction.kind === 'expense')
    .reduce<Record<string, number>>((categories, transaction) => {
      categories[transaction.category] =
        (categories[transaction.category] ?? 0) + transaction.amount
      return categories
    }, {})

  const colors = ['#8b78ff', '#55d7e8', '#bd8bff', '#6885f5', '#55cbb2', '#f4a27d']

  return Object.entries(totals)
    .map(([name, value], index) => ({
      name,
      value,
      color: colors[index % colors.length] ?? '#8b78ff',
    }))
    .sort((first, second) => second.value - first.value)
}

export const CURRENT_MONTH_TRANSACTIONS = DEMO_TRANSACTIONS.filter((transaction) =>
  transaction.date.startsWith('2026-12'),
)
