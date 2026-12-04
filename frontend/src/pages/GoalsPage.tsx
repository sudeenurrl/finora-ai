import { motion, useReducedMotion } from 'motion/react'
import { DEMO_SAVINGS_GOALS } from '../data/demoFinance'
import { formatCurrency } from '../lib/format'

export function GoalsPage() {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className="page-content detail-page"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.24 }}
    >
      <div className="overview-intro">
        <p>Small steps, meaningful milestones. Progress is fictional demo data.</p>
        <span className="demo-data-badge"><i /> FICTIONAL DEMO DATA</span>
      </div>
      <div className="goal-page-grid">
        {DEMO_SAVINGS_GOALS.map((goal, index) => {
          const progress = Math.min((goal.saved / goal.target) * 100, 100)
          return (
            <motion.article
              className="surface-card goal-detail-card"
              key={goal.id}
              initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.3, delay: reduceMotion ? 0 : index * 0.08 }}
            >
              <span className={`goal-symbol goal-symbol-${goal.accent}`} />
              <span className="panel-kicker">SAVING TOWARD</span>
              <h2>{goal.name}</h2>
              <div className="goal-detail-amount">
                <strong>{formatCurrency(goal.saved)}</strong>
                <span>of {formatCurrency(goal.target)}</span>
              </div>
              <div className={`goal-progress goal-progress-${goal.accent}`}>
                <motion.span
                  initial={{ width: reduceMotion ? `${progress}%` : '0%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : 0.2 + index * 0.1 }}
                />
              </div>
              <p>{Math.round(progress)}% there · Target {goal.dueLabel}</p>
            </motion.article>
          )
        })}
      </div>
    </motion.div>
  )
}
