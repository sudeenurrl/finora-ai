import { ArrowUpRight, Lightbulb } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { formatCurrency } from '../lib/format'

interface InsightCardProps {
  savingsRate: number
  savings: number
}

export function InsightCard({ savingsRate, savings }: InsightCardProps) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.section
      className="insight-card"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.4, delay: reduceMotion ? 0 : 0.43 }}
    >
      <div className="insight-orb" aria-hidden="true" />
      <div className="insight-head">
        <span className="insight-icon"><Lightbulb size={17} aria-hidden="true" /></span>
        <span>FINORA INSIGHT</span>
        <span className="insight-preview">PREVIEW</span>
      </div>
      <p>
        You saved <strong>{formatCurrency(savings, true)}</strong> this month — about{' '}
        <strong>{Math.round(savingsRate)}%</strong> of your income. A steady start
        toward your next goal.
      </p>
      <div className="insight-footer">
        <span>Based on your fictional demo activity</span>
        <ArrowUpRight size={15} aria-hidden="true" />
      </div>
    </motion.section>
  )
}
