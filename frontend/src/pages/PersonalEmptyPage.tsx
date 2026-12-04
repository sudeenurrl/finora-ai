import { ArrowRight, CircleDashed } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { NAVIGATION_ITEMS } from '../data/navigation'
import type { PageId } from '../types/finance'

interface PersonalEmptyPageProps {
  pageId: PageId
  onNavigate: (pageId: PageId) => void
}

export function PersonalEmptyPage({ pageId, onNavigate }: PersonalEmptyPageProps) {
  const reduceMotion = useReducedMotion()
  const page = NAVIGATION_ITEMS.find((item) => item.id === pageId)
  const Icon = page?.icon ?? CircleDashed

  return (
    <motion.div
      className="page-content placeholder-page personal-empty-page"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.24 }}
    >
      <section className="placeholder-card">
        <span className="placeholder-icon"><Icon size={24} aria-hidden="true" /></span>
        <span className="placeholder-badge">PERSONAL MODE · EMPTY</span>
        <h2>{page?.label ?? 'Personal finances'} are empty</h2>
        <p>
          Personal Mode never includes fictional demo balances or transactions.
          This area has no personal records yet.
        </p>
        <div className="placeholder-divider" />
        <div className="placeholder-foot">
          <span>Completed transactions and connected accounts are not part of this checkpoint.</span>
        </div>
        <button
          className="primary-button personal-empty-action"
          type="button"
          onClick={() => onNavigate('paycheck-planner')}
        >
          Open Paycheck Planner <ArrowRight size={15} aria-hidden="true" />
        </button>
      </section>
    </motion.div>
  )
}
