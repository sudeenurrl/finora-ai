import type {
  Account,
  MonthlyFlow,
  SavingsGoal,
  Transaction,
} from '../types/finance'

export const DEMO_ACCOUNTS: Account[] = [
  {
    id: 'everyday',
    name: 'Everyday checking',
    institution: 'Northstar',
    balance: 12684.32,
    type: 'Checking',
    accent: 'violet',
  },
  {
    id: 'savings',
    name: 'High-yield savings',
    institution: 'Northstar',
    balance: 28750,
    type: 'Savings',
    accent: 'cyan',
  },
  {
    id: 'reserve',
    name: 'Future reserve',
    institution: 'Finora Vault',
    balance: 6822.1,
    type: 'Reserve',
    accent: 'lavender',
  },
]

export const DEMO_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-01',
    merchant: 'Northstar Payroll',
    category: 'Salary',
    date: '2026-12-01',
    amount: 7200,
    kind: 'income',
    account: 'Everyday checking',
  },
  {
    id: 'tx-02',
    merchant: 'Juniper Apartments',
    category: 'Housing',
    date: '2026-12-02',
    amount: 1850,
    kind: 'expense',
    account: 'Everyday checking',
  },
  {
    id: 'tx-03',
    merchant: 'Whole Foods Market',
    category: 'Groceries',
    date: '2026-12-03',
    amount: 128.46,
    kind: 'expense',
    account: 'Everyday checking',
  },
  {
    id: 'tx-04',
    merchant: 'Freelance Studio',
    category: 'Freelance',
    date: '2026-12-04',
    amount: 1450,
    kind: 'income',
    account: 'Everyday checking',
  },
  {
    id: 'tx-05',
    merchant: 'Blue Bottle Coffee',
    category: 'Dining',
    date: '2026-12-05',
    amount: 18.5,
    kind: 'expense',
    account: 'Everyday checking',
  },
  {
    id: 'tx-06',
    merchant: 'Metro Transit',
    category: 'Transport',
    date: '2026-12-06',
    amount: 42,
    kind: 'expense',
    account: 'Everyday checking',
  },
  {
    id: 'tx-07',
    merchant: 'Northstar Internet',
    category: 'Utilities',
    date: '2026-12-07',
    amount: 74.99,
    kind: 'expense',
    account: 'Everyday checking',
  },
  {
    id: 'tx-08',
    merchant: 'Farmers Market',
    category: 'Groceries',
    date: '2026-12-08',
    amount: 86.25,
    kind: 'expense',
    account: 'Everyday checking',
  },
  {
    id: 'tx-09',
    merchant: 'Canvas & Clay',
    category: 'Shopping',
    date: '2026-12-09',
    amount: 96.4,
    kind: 'expense',
    account: 'Everyday checking',
  },
  {
    id: 'tx-10',
    merchant: 'Evergreen Market',
    category: 'Groceries',
    date: '2026-12-10',
    amount: 112.3,
    kind: 'expense',
    account: 'Everyday checking',
  },
]

export const DEMO_MONTHLY_FLOW: MonthlyFlow[] = [
  { month: 'Jul', income: 7650, expenses: 4310 },
  { month: 'Aug', income: 8100, expenses: 4620 },
  { month: 'Sep', income: 7900, expenses: 4180 },
  { month: 'Oct', income: 8350, expenses: 4890 },
  { month: 'Nov', income: 8200, expenses: 4510 },
  {
    month: 'Dec',
    income: DEMO_TRANSACTIONS.filter((transaction) => transaction.kind === 'income')
      .reduce((total, transaction) => total + transaction.amount, 0),
    expenses: DEMO_TRANSACTIONS.filter((transaction) => transaction.kind === 'expense')
      .reduce((total, transaction) => total + transaction.amount, 0),
  },
]

export const DEMO_SAVINGS_GOALS: SavingsGoal[] = [
  {
    id: 'coast',
    name: 'Coastal getaway',
    saved: 2840,
    target: 5000,
    dueLabel: 'Aug 2027',
    accent: 'violet',
  },
  {
    id: 'cushion',
    name: 'Peace-of-mind fund',
    saved: 7350,
    target: 10000,
    dueLabel: 'Oct 2027',
    accent: 'cyan',
  },
]

export const CURRENT_MONTH_LABEL = 'December 2026'
