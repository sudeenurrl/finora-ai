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
          to a local account to create a private Personal Mode workspace.
        </p>
        <div className="placeholder-divider" />
        <div className="placeholder-foot">
          <span>Personal information is saved on this device and is not encrypted at rest.</span>
        </div>
        <button className="primary-button personal-empty-action" type="button" onClick={onSwitch}>
          Sign in or create account <ArrowRight size={15} aria-hidden="true" />
        </button>
      </section>
    </motion.div>
  )
}
