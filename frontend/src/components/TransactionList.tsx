import {
  ArrowDownLeft,
  ArrowUpRight,
  BusFront,
  Coffee,
  House,
  ShoppingBag,
  ShoppingCart,
  Wifi,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { formatCurrency, formatDate } from '../lib/format'
import type { Transaction } from '../types/finance'

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Housing: House,
  Groceries: ShoppingCart,
  Dining: Coffee,
  Transport: BusFront,
  Utilities: Wifi,
  Shopping: ShoppingBag,
}

interface TransactionListProps {
  transactions: Transaction[]
  limit?: number
}

export function TransactionList({ transactions, limit }: TransactionListProps) {
  const visibleTransactions = limit ? transactions.slice(0, limit) : transactions

  return (
    <div className="transaction-list">
      {visibleTransactions.map((transaction) => {
        const isIncome = transaction.kind === 'income'
        const CategoryIcon = CATEGORY_ICONS[transaction.category] ?? ShoppingBag
        const DirectionIcon = isIncome ? ArrowDownLeft : ArrowUpRight
        return (
          <div className="transaction-row" key={transaction.id}>
            <span className={`transaction-icon transaction-icon-${transaction.kind}`}>
              <CategoryIcon size={17} aria-hidden="true" />
            </span>
            <span className="transaction-description">
              <strong>{transaction.merchant}</strong>
              <span>{transaction.category} <i /> {formatDate(transaction.date)}</span>
            </span>
            <span className={`transaction-amount${isIncome ? ' amount-income' : ''}`}>
              <DirectionIcon size={13} aria-hidden="true" />
              {isIncome ? '+' : '-'}{formatCurrency(transaction.amount)}
            </span>
          </div>
        )
      })}
    </div>
  )
}
