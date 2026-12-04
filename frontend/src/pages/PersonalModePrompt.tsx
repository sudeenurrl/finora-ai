import { ArrowRight, LockKeyhole } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'

interface PersonalModePromptProps {
  onSwitch: () => void
}

export function PersonalModePrompt({ onSwitch }: PersonalModePromptProps) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className="page-content placeholder-page"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.24 }}
    >
      <section className="placeholder-card">
        <span className="placeholder-icon"><LockKeyhole size={23} aria-hidden="true" /></span>
        <span className="placeholder-badge">PERSONAL FINANCES</span>
        <h2>Plan with your own numbers</h2>
        <p>
          Paycheck Planner is separate from the fictional demo dashboard. Switch
          to Personal Mode to start with a clean, empty personal workspace.
        </p>
        <div className="placeholder-divider" />
        <div className="placeholder-foot">
          <span>Your personal details stay in memory for this session only.</span>
        </div>
        <button className="primary-button personal-empty-action" type="button" onClick={onSwitch}>
          Switch to Personal Mode <ArrowRight size={15} aria-hidden="true" />
        </button>
      </section>
    </motion.div>
  )
}
