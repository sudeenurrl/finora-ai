import { Check, Moon, Sun } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { Theme } from '../types/finance'

interface SettingsPageProps {
  theme: Theme
  onToggleTheme: () => void
}

export function SettingsPage({ theme, onToggleTheme }: SettingsPageProps) {
  const reduceMotion = useReducedMotion()
  const ThemeIcon = theme === 'dark' ? Moon : Sun

  return (
    <motion.div
      className="page-content detail-page"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.24 }}
    >
      <div className="overview-intro">
        <p>A few thoughtful choices to make Finora feel like yours.</p>
      </div>
      <section className="surface-card settings-card">
        <div className="panel-heading">
          <div>
            <span className="panel-kicker">APPEARANCE</span>
            <h2>Color theme</h2>
          </div>
          <ThemeIcon size={18} aria-hidden="true" />
        </div>
        <p>Choose the look that feels right. Your preference is saved on this device.</p>
        <div className="theme-choice-row" role="group" aria-label="Color theme">
          {(['dark', 'light'] as const).map((choice) => {
            const Icon = choice === 'dark' ? Moon : Sun
            const selected = choice === theme
            return (
              <button
                className={`theme-choice${selected ? ' theme-choice-selected' : ''}`}
                key={choice}
                type="button"
                onClick={() => {
                  if (!selected) onToggleTheme()
                }}
                aria-pressed={selected}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{choice === 'dark' ? 'Midnight' : 'Soft light'}</span>
                {selected && <Check size={15} aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      </section>
      <section className="surface-card privacy-card">
        <span className="panel-kicker">PRIVACY FIRST</span>
        <h2>Your information stays yours</h2>
        <p>
          Demo Mode uses fictional information. Personal Mode holds paycheck
          plans in memory only for this session. Nothing connects to a bank or
          leaves this app.
        </p>
      </section>
    </motion.div>
  )
}
