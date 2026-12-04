import { ArrowUpRight, Sparkles } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { NavigationItem } from '../types/finance'

interface PlaceholderPageProps {
  item: NavigationItem
}

export function PlaceholderPage({ item }: PlaceholderPageProps) {
  const reduceMotion = useReducedMotion()
  const Icon = item.icon

  return (
    <motion.div
      className="page-content placeholder-page"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.24 }}
    >
      <section className="placeholder-card">
        <span className="placeholder-glow" aria-hidden="true" />
        <span className="placeholder-icon"><Icon size={25} aria-hidden="true" /></span>
        <span className="placeholder-badge"><Sparkles size={12} /> IN DEVELOPMENT</span>
        <h2>{item.label}, thoughtfully considered.</h2>
        <p>{item.description}</p>
        <div className="placeholder-divider" />
        <div className="placeholder-foot">
          <span>This feature is planned for a future Finora build.</span>
          <ArrowUpRight size={15} aria-hidden="true" />
        </div>
        <p className="placeholder-data-note">
          No financial connections or personal account data are used in this preview.
        </p>
      </section>
    </motion.div>
  )
}
