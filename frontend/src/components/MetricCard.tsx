import type { LucideIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

interface MetricCardProps {
  label: string
  value: ReactNode
  delta: ReactNode
  deltaNote: string
  icon: LucideIcon
  accent: 'violet' | 'cyan' | 'mint'
  index: number
}

export function MetricCard({
  label,
  value,
  delta,
  deltaNote,
  icon: Icon,
  accent,
  index,
}: MetricCardProps) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.article
      className={`metric-card metric-${accent}`}
      initial={{ opacity: 0, y: reduceMotion ? 0 : 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.38, delay: reduceMotion ? 0 : index * 0.07 }}
      whileHover={reduceMotion ? undefined : { y: -3 }}
    >
      <div className="metric-card-top">
        <span className="metric-label">{label}</span>
        <span className="metric-icon"><Icon size={17} aria-hidden="true" /></span>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-foot">
        <span className="metric-delta">{delta}</span>
        <span>{deltaNote}</span>
      </div>
      <span className="metric-glow" aria-hidden="true" />
    </motion.article>
  )
}
