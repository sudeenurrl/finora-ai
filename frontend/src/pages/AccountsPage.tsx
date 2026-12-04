import { ArrowUpRight, Landmark } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { DEMO_ACCOUNTS } from '../data/demoFinance'
import { formatCurrency } from '../lib/format'

export function AccountsPage() {
  const reduceMotion = useReducedMotion()
  const total = DEMO_ACCOUNTS.reduce((sum, account) => sum + account.balance, 0)

  return (
    <motion.div
      className="page-content detail-page"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.24 }}
    >
      <div className="overview-intro">
        <p>Fictional demo accounts gathered in one place.</p>
        <span className="demo-data-badge"><i /> FICTIONAL DEMO DATA</span>
      </div>
      <section className="account-summary surface-card">
        <span className="panel-kicker">TOTAL ACROSS DEMO ACCOUNTS</span>
        <strong>{formatCurrency(total)}</strong>
        <span>Balances are illustrative and are not connected to a financial institution.</span>
      </section>
      <div className="account-grid">
        {DEMO_ACCOUNTS.map((account, index) => (
          <motion.article
            className={`account-card account-card-${account.accent}`}
            key={account.id}
            initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.3, delay: reduceMotion ? 0 : index * 0.08 }}
          >
            <div className="account-card-top">
              <span className={`account-icon account-icon-${account.accent}`}>
                <Landmark size={18} aria-hidden="true" />
              </span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </div>
            <span className="account-institution">{account.institution} · {account.type}</span>
            <h2>{account.name}</h2>
            <strong>{formatCurrency(account.balance)}</strong>
            <span className="account-number">•••• 4821 <i /> FICTIONAL ACCOUNT</span>
          </motion.article>
        ))}
      </div>
    </motion.div>
  )
}
