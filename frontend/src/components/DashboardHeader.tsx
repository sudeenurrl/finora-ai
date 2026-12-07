import { Bell, ChevronDown } from 'lucide-react'
import { NAVIGATION_ITEMS } from '../data/navigation'
import { AccountMenu } from './AccountMenu'
import type { PublicAccount } from '../types/auth'
import type { FinancialMode, PageId, Theme } from '../types/finance'
import { ThemeToggle } from './ThemeToggle'

interface DashboardHeaderProps {
  activePage: PageId
  dataMode: FinancialMode
  theme: Theme
  personalName: string
  personalInitials: string
  account: PublicAccount | null
  saveStatus: 'saved' | 'saving' | 'error'
  onModeChange: (mode: FinancialMode) => void
  onToggleTheme: () => void
  onLogout: () => Promise<void>
}

export function DashboardHeader({
  activePage,
  dataMode,
  theme,
  personalName,
  personalInitials,
  account,
  saveStatus,
  onModeChange,
  onToggleTheme,
  onLogout,
}: DashboardHeaderProps) {
  const currentPage = NAVIGATION_ITEMS.find((item) => item.id === activePage)

  return (
    <header className="dashboard-header">
      <div className="header-title-block">
        <span className="header-kicker">
          FINORA / {dataMode === 'demo' ? 'DEMO DATA' : 'PERSONAL MODE'}
        </span>
        <h1>{currentPage?.label ?? 'Overview'}</h1>
      </div>
      <div className="header-controls">
        <div className="mode-switch" role="group" aria-label="Financial data mode">
          {(['demo', 'personal'] as const).map((mode) => (
            <button
              className={`mode-switch-option${dataMode === mode ? ' mode-switch-active' : ''}`}
              key={mode}
              type="button"
              onClick={() => onModeChange(mode)}
              aria-pressed={dataMode === mode}
            >
              {mode === 'demo' ? 'Demo Mode' : 'Personal Mode'}
            </button>
          ))}
        </div>
        <div className="header-period" aria-label={dataMode === 'demo' ? 'Demo period December 2026' : 'Personal data stored on this device'}>
          <span className="period-dot" />
          {dataMode === 'demo' ? (
            <>
              <span>December 2026</span>
              <ChevronDown size={14} aria-hidden="true" />
            </>
          ) : (
            <span>LOCAL DATA</span>
          )}
        </div>
        {dataMode === 'personal' && (
          <span className={`save-state save-state-${saveStatus}`} role="status" aria-live="polite">
            {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'error' ? 'Save failed' : 'Saved'}
          </span>
        )}
        <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
        <span className="icon-button notification-button" role="img" aria-label="Notification preview">
          <Bell size={17} aria-hidden="true" />
          <span />
        </span>
        {account ? (
          <AccountMenu
            account={account}
            preferredName={personalName}
            onLogout={onLogout}
          />
        ) : (
          <div
            className="avatar"
            aria-label={dataMode === 'demo'
              ? 'Fictional demo profile'
              : personalName ? `${personalName} personal profile` : 'Personal workspace'}
          >
            {dataMode === 'demo' ? 'AR' : personalInitials}
          </div>
        )}
      </div>
    </header>
  )
}
