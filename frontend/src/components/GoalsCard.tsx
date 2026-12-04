import { ArrowUpRight, Target } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { DEMO_SAVINGS_GOALS } from '../data/demoFinance'
import { formatCurrency } from '../lib/format'

export function GoalsCard() {
  const reduceMotion = useReducedMotion()

  return (
    <motion.section
      className="surface-card goals-card"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.4, delay: reduceMotion ? 0 : 0.38 }}
    >
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">LITTLE BY LITTLE</span>
          <h2>Savings goals</h2>
        </div>
        <span className="panel-heading-icon"><Target size={17} aria-hidden="true" /></span>
      </div>
      <div className="goals-list">
        {DEMO_SAVINGS_GOALS.map((goal, index) => {
          const progress = Math.min((goal.saved / goal.target) * 100, 100)
          return (
            <div className="goal-item" key={goal.id}>
              <div className="goal-topline">
                <span className={`goal-symbol goal-symbol-${goal.accent}`}>
                  <Target size={15} aria-hidden="true" />
                </span>
                <div className="goal-title">
                  <strong>{goal.name}</strong>
                  <span>Target · {goal.dueLabel}</span>
                </div>
                <ArrowUpRight size={14} className="goal-arrow" aria-hidden="true" />
              </div>
              <div
                className={`goal-progress goal-progress-${goal.accent}`}
                role="progressbar"
                aria-label={`${goal.name} progress`}
                aria-valuenow={Math.round(progress)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <motion.span
                  initial={{ width: reduceMotion ? `${progress}%` : '0%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : 0.3 + index * 0.12 }}
                />
              </div>
              <div className="goal-values">
                <strong>{formatCurrency(goal.saved, true)} <span>saved</span></strong>
                <span>{Math.round(progress)}% of {formatCurrency(goal.target, true)}</span>
              </div>
            </div>
          )
        })}
      </div>
    </motion.section>
  )
}
