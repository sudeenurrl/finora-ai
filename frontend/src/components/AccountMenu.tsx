import { ChevronDown, LogOut, UserRound } from 'lucide-react'
import { useState } from 'react'
import type { PublicAccount } from '../types/auth'
import { getAvatarInitials } from '../lib/onboarding'

interface AccountMenuProps {
  account: PublicAccount
  preferredName: string
  onLogout: () => Promise<void>
  variant?: 'avatar' | 'settings'
}

export function AccountMenu({
  account,
  preferredName,
  onLogout,
  variant = 'avatar',
}: AccountMenuProps) {
  const [logoutError, setLogoutError] = useState('')
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const logout = async () => {
    setLogoutError('')
    setIsLoggingOut(true)
    try {
      await onLogout()
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Unable to log out. Please try again.')
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <details className={`account-menu account-menu-${variant}`}>
      <summary
        className={variant === 'avatar' ? 'avatar account-menu-avatar' : 'account-menu-settings-trigger'}
        aria-label={variant === 'avatar' ? 'Open account menu' : 'Open account settings'}
      >
        {variant === 'avatar' ? (
          getAvatarInitials(preferredName)
        ) : (
          <>
            <UserRound size={17} aria-hidden="true" />
            <span>Account</span>
            <ChevronDown size={14} aria-hidden="true" />
          </>
        )}
      </summary>
      <div className="account-menu-popover">
        <div className="account-menu-identity">
          <strong>{preferredName || 'Your account'}</strong>
          <span>{account.email}</span>
        </div>
        {logoutError && <p className="field-error" role="alert">{logoutError}</p>}
        <button
          type="button"
          className="account-menu-logout"
          onClick={logout}
          disabled={isLoggingOut}
        >
          <LogOut size={15} aria-hidden="true" />
          {isLoggingOut ? 'Logging out…' : 'Log out'}
        </button>
      </div>
    </details>
  )
}
