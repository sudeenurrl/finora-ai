import { ArrowDownRight, ArrowUpRight, PiggyBank, WalletCards } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { CashflowChart } from '../components/CashflowChart'
import { GoalsCard } from '../components/GoalsCard'
import { InsightCard } from '../components/InsightCard'
import { MetricCard } from '../components/MetricCard'
import { SpendingChart } from '../components/SpendingChart'
import { TransactionList } from '../components/TransactionList'
import { CURRENT_MONTH_LABEL, DEMO_TRANSACTIONS } from '../data/demoFinance'
import { getFinancialSummary, getSpendingBreakdown } from '../lib/financeSummary'
import { formatCurrency } from '../lib/format'
import type { PageId } from '../types/finance'
import { BalanceCounter } from '../components/BalanceCounter'

interface OverviewPageProps {
  onNavigate: (page: PageId) => void
}

export function OverviewPage({ onNavigate }: OverviewPageProps) {
  const reduceMotion = useReducedMotion()
  const summary = getFinancialSummary(DEMO_TRANSACTIONS)
  const spendingBreakdown = getSpendingBreakdown(DEMO_TRANSACTIONS)
  const recentTransactions = [...DEMO_TRANSACTIONS].reverse()

  return (
    <motion.div
      className="page-content overview-page"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reduceMotion ? 0 : -5 }}
      transition={{ duration: reduceMotion ? 0 : 0.24 }}
    >
      <div className="overview-intro">
        <div>
          <p>Here&apos;s your money, finding its rhythm.</p>
        </div>
        <span className="demo-data-badge"><i /> FICTIONAL DEMO DATA</span>
      </div>

      <section className="metrics-grid" aria-label="Monthly financial summary">
        <MetricCard
          label="Total balance"
          value={<BalanceCounter value={summary.balance} />}
          delta="Across 3 accounts"
          deltaNote="demo accounts"
          icon={WalletCards}
          accent="violet"
          index={0}
        />
        <MetricCard
          label="Monthly income"
          value={<BalanceCounter value={summary.income} />}
          delta={<><ArrowUpRight size={13} /> Income</>}
          deltaNote="this month"
          icon={ArrowDownRight}
          accent="cyan"
          index={1}
        />
        <MetricCard
          label="Monthly expenses"
          value={<BalanceCounter value={summary.expenses} />}
          delta={<><ArrowDownRight size={13} /> Spending</>}
          deltaNote="this month"
          icon={ArrowUpRight}
          accent="violet"
          index={2}
        />
        <MetricCard
          label="Monthly savings"
          value={<BalanceCounter value={summary.savings} />}
          delta={<><PiggyBank size={13} /> {Math.round(summary.savingsRate)}% saved</>}
          deltaNote="of your income"
          icon={PiggyBank}
          accent="mint"
          index={3}
        />
      </section>

      <section className="charts-grid" aria-label="Financial charts">
        <CashflowChart />
        <SpendingChart
          segments={spendingBreakdown}
          total={summary.expenses}
        />
      </section>

      <section className="lower-grid">
        <div className="surface-card recent-card">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">THE LATEST</span>
              <h2>Recent transactions</h2>
            </div>
            <button
              className="text-link"
              type="button"
              onClick={() => onNavigate('transactions')}
            >
              View all <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </div>
          <TransactionList transactions={recentTransactions} limit={5} />
        </div>
        <div className="lower-right-column">
          <GoalsCard />
          <InsightCard savingsRate={summary.savingsRate} savings={summary.savings} />
        </div>
      </section>
      <p className="dashboard-footnote">
        All amounts are fictional · Monthly snapshot for {CURRENT_MONTH_LABEL} · {formatCurrency(summary.savings, true)} set aside this month
      </p>
    </motion.div>
  )
}
