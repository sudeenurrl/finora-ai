import { Moon, Sun } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { Theme } from '../types/finance'

interface ThemeToggleProps {
  theme: Theme
  onToggle: () => void
  compact?: boolean
}

export function ThemeToggle({ theme, onToggle, compact = false }: ThemeToggleProps) {
  const reduceMotion = useReducedMotion()
  const nextTheme = theme === 'dark' ? 'light' : 'dark'
  const Icon = theme === 'dark' ? Sun : Moon

  return (
    <motion.button
      className={`theme-toggle${compact ? ' theme-toggle-compact' : ''}`}
      type="button"
      onClick={onToggle}
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
      whileHover={reduceMotion ? undefined : { scale: 1.04 }}
      whileTap={reduceMotion ? undefined : { scale: 0.95 }}
      transition={{ duration: reduceMotion ? 0 : 0.16 }}
    >
      <Icon size={16} aria-hidden="true" />
      {!compact && <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>}
    </motion.button>
  )
}
