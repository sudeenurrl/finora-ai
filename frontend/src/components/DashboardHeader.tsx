import { Bell, ChevronDown } from 'lucide-react'
import { NAVIGATION_ITEMS } from '../data/navigation'
import type { PageId, Theme } from '../types/finance'
import { ThemeToggle } from './ThemeToggle'

interface DashboardHeaderProps {
  activePage: PageId
  theme: Theme
  onToggleTheme: () => void
}

export function DashboardHeader({
  activePage,
  theme,
  onToggleTheme,
}: DashboardHeaderProps) {
  const currentPage = NAVIGATION_ITEMS.find((item) => item.id === activePage)

  return (
    <header className="dashboard-header">
      <div className="header-title-block">
        <span className="header-kicker">FINORA / PERSONAL</span>
        <h1>{currentPage?.label ?? 'Overview'}</h1>
      </div>
      <div className="header-controls">
        <div className="header-period">
          <span className="period-dot" />
          <span>December 2026</span>
          <ChevronDown size={14} aria-hidden="true" />
        </div>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
        <span className="icon-button notification-button" role="img" aria-label="Notification preview">
          <Bell size={17} aria-hidden="true" />
          <span />
        </span>
        <div className="avatar" aria-label="Demo profile">AR</div>
      </div>
    </header>
  )
}
