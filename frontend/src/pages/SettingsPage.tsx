import { Check, Moon, Save, ShieldCheck, Sun, UserRound } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { FINANCIAL_PRIORITY_OPTIONS } from '../data/financialPriorities'
import { getAvatarInitials, validateFirstName } from '../lib/onboarding'
import { AccountMenu } from '../components/AccountMenu'
import type { PublicAccount } from '../types/auth'
import type { FinancialMode, Theme } from '../types/finance'
import type { FinancialPriority, PersonalProfile } from '../types/profile'

interface SettingsPageProps {
  theme: Theme
  onToggleTheme: () => void
  mode: FinancialMode
  profile: PersonalProfile
  onSaveProfile: (profile: PersonalProfile) => void
  account: PublicAccount | null
  saveStatus: 'saved' | 'saving' | 'error'
  onLogout: () => Promise<void>
}

export function SettingsPage({
  theme,
  onToggleTheme,
  mode,
  profile,
  onSaveProfile,
  account,
  saveStatus,
  onLogout,
}: SettingsPageProps) {
  const reduceMotion = useReducedMotion()
  const ThemeIcon = theme === 'dark' ? Moon : Sun
  const [firstName, setFirstName] = useState(profile.firstName)
  const [priorities, setPriorities] = useState<FinancialPriority[]>(profile.priorities)
  const [nameError, setNameError] = useState('')
  const togglePriority = (priority: FinancialPriority) => {
    const updatedPriorities = priorities.includes(priority)
      ? priorities.filter((value) => value !== priority)
      : [...priorities, priority]
    setPriorities(updatedPriorities)
    let nameToSave = profile.firstName
    try {
      nameToSave = validateFirstName(firstName)
      setNameError('')
    } catch (error) {
      setNameError(error instanceof Error ? error.message : 'Enter a valid preferred name.')
    }
    onSaveProfile({ firstName: nameToSave, priorities: updatedPriorities })
  }

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try {
      onSaveProfile({
        firstName: validateFirstName(firstName),
        priorities: [...priorities],
      })
      setNameError('')
    } catch (error) {
      setNameError(error instanceof Error ? error.message : 'Enter a valid preferred name.')
    }
  }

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
      {account && (
        <section className="surface-card settings-card account-settings-card">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">LOCAL ACCOUNT</span>
              <h2>Account access</h2>
            </div>
            <ShieldCheck size={18} aria-hidden="true" />
          </div>
          <p>Signed in as {account.email}. Your account is stored on this device.</p>
          <AccountMenu
            account={account}
            preferredName={profile.firstName}
            onLogout={onLogout}
            variant="settings"
          />
        </section>
      )}
      {mode === 'personal' && (
        <section className="surface-card settings-card profile-settings-card">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">PERSONAL PROFILE</span>
              <h2>Make Finora yours</h2>
            </div>
            <UserRound size={18} aria-hidden="true" />
          </div>
          <p>Your profile and priorities are automatically saved to your local account.</p>
          <form className="profile-settings-form" onSubmit={saveProfile} noValidate>
            <div className="form-field">
              <label htmlFor="settings-first-name">
                Preferred first name <small>Optional</small>
              </label>
              <div className="profile-name-input-row">
                <span className="profile-initials-preview" role="img" aria-label={`Avatar initials: ${getAvatarInitials(firstName)}`}>
                  {getAvatarInitials(firstName)}
                </span>
                <input
                  id="settings-first-name"
                  type="text"
                  autoComplete="given-name"
                  maxLength={40}
                  value={firstName}
                  onChange={(event) => {
                    setFirstName(event.target.value)
                    try {
                      const validName = validateFirstName(event.target.value)
                      setNameError('')
                      onSaveProfile({ firstName: validName, priorities })
                    } catch (error) {
                      setNameError(error instanceof Error ? error.message : 'Enter a valid preferred name.')
                    }
                  }}
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={nameError ? 'settings-name-error' : 'settings-name-help'}
                />
              </div>
              {nameError ? (
                <span className="field-error" id="settings-name-error">{nameError}</span>
              ) : (
                <span className="field-help" id="settings-name-help">Your avatar initials update as you type.</span>
              )}
            </div>
            <fieldset className="profile-priorities-fieldset">
              <legend>Your financial priorities</legend>
              <span className="field-help">These are preferences only—not funded goals or completed transactions.</span>
              <div className="profile-priorities-grid">
                {FINANCIAL_PRIORITY_OPTIONS.map(({ id, label }) => (
                  <label className="profile-priority-option" key={id}>
                    <input
                      type="checkbox"
                      checked={priorities.includes(id)}
                      onChange={() => togglePriority(id)}
                    />
                    <span className="profile-priority-check" aria-hidden="true">
                      {priorities.includes(id) && <Check size={12} />}
                    </span>
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="profile-settings-actions">
              <span role="status" aria-live="polite">
                {nameError && 'Correct the name field to save that change.'}
                {!nameError && saveStatus === 'saving' && 'Saving changes…'}
                {!nameError && saveStatus === 'saved' && 'All changes saved on this device.'}
                {!nameError && saveStatus === 'error' && 'Could not save changes. Please try again.'}
              </span>
              <button className="primary-button" type="submit">
                <Save size={15} aria-hidden="true" />
                Save profile
              </button>
            </div>
          </form>
        </section>
      )}
      <section className="surface-card privacy-card">
        <span className="panel-kicker">PRIVACY FIRST</span>
        <h2>Your information stays yours</h2>
        <p>
          Demo Mode uses fictional information. Personal information is stored
          locally in SQLite on this device and is not encrypted at rest. Nothing
          connects to a bank or cloud service.
        </p>
      </section>
    </motion.div>
  )
}
