import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { TransactionList } from '../components/TransactionList'
import { DEMO_TRANSACTIONS } from '../data/demoFinance'
import { formatCurrency } from '../lib/format'

export function TransactionsPage() {
  const reduceMotion = useReducedMotion()
  const income = DEMO_TRANSACTIONS
    .filter((transaction) => transaction.kind === 'income')
    .reduce((total, transaction) => total + transaction.amount, 0)
  const expenses = DEMO_TRANSACTIONS
    .filter((transaction) => transaction.kind === 'expense')
    .reduce((total, transaction) => total + transaction.amount, 0)

  return (
    <motion.div
      className="page-content detail-page"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.24 }}
    >
      <div className="overview-intro">
        <p>A simple, fictional record of money in motion.</p>
        <span className="demo-data-badge"><i /> FICTIONAL DEMO DATA</span>
      </div>
      <div className="detail-summary-grid">
        <div className="summary-tile">
          <span><ArrowDownLeft size={15} /> Income this month</span>
          <strong className="summary-income">{formatCurrency(income)}</strong>
        </div>
        <div className="summary-tile">
          <span><ArrowUpRight size={15} /> Expenses this month</span>
          <strong>{formatCurrency(expenses)}</strong>
        </div>
      </div>
      <section className="surface-card detail-transactions">
        <div className="panel-heading">
          <div>
            <span className="panel-kicker">DECEMBER 2026</span>
            <h2>All transactions</h2>
          </div>
          <span className="transaction-count">{DEMO_TRANSACTIONS.length} demo items</span>
        </div>
        <TransactionList transactions={[...DEMO_TRANSACTIONS].reverse()} />
      </section>
    </motion.div>
  )
}
