import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, LockKeyhole, Mail, Sparkles, UserRound } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import type { AuthSession } from '../types/auth'

export type AuthMode = 'register' | 'login'

interface AuthScreenProps {
  mode: AuthMode
  available: boolean
  initialError?: string
  onModeChange: (mode: AuthMode) => void
  onBack: () => void
  onAuthenticated: (session: AuthSession, isNewAccount: boolean) => Promise<void>
}

export function AuthScreen({
  mode,
  available,
  initialError,
  onModeChange,
  onBack,
  onAuthenticated,
}: AuthScreenProps) {
  const reduceMotion = useReducedMotion()
  const [preferredName, setPreferredName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const initialErrors: Record<string, string> = initialError ? { form: initialError } : {}
  const [errors, setErrors] = useState(initialErrors)
  const [loading, setLoading] = useState(false)
  const isRegister = mode === 'register'

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (isRegister && preferredName.trim()) {
      if (
        preferredName.trim().length > 40 ||
        !/^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u.test(preferredName.trim())
      ) {
        nextErrors.preferredName = 'Use up to 40 letters, with spaces, apostrophes, or hyphens if needed.'
      }
    }
    if (isRegister && password.length < 12) {
      nextErrors.password = 'Use at least 12 characters.'
    } else if (password.length > 1024) {
      nextErrors.password = 'Password must be at most 1024 characters.'
    }
    if (isRegister && password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setLoading(true)
    try {
      if (!window.finora) {
        throw new Error('Accounts are available only in the Finora desktop app.')
      }
      const session = isRegister
        ? await window.finora.register({
          email: email.trim(),
          preferredName: preferredName.trim(),
          password,
        })
        : await window.finora.login({ email: email.trim(), password })
      await onAuthenticated(session, isRegister)
    } catch (error) {
      setErrors({
        form: error instanceof Error
          ? error.message
          : 'Unable to sign in. Please try again.',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.main
      className="auth-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.25 }}
      aria-labelledby="auth-title"
    >
      <header className="onboarding-topbar auth-topbar">
        <div className="wordmark" aria-label="Finora AI">
          <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
          <span>finora<span className="wordmark-ai">.ai</span></span>
        </div>
        <button className="onboarding-back-link" type="button" onClick={onBack} disabled={loading}>
          <ArrowLeft size={15} aria-hidden="true" />
          Back to welcome
        </button>
      </header>

      <section className="auth-card">
        <div className="auth-heading">
          <span className="onboarding-heading-icon">
            {isRegister ? <Sparkles size={17} aria-hidden="true" /> : <KeyRound size={17} aria-hidden="true" />}
          </span>
          <span className="panel-kicker">{isRegister ? 'YOUR PERSONAL START' : 'WELCOME BACK'}</span>
          <h1 id="auth-title">{isRegister ? 'Create your account' : 'Log in to Finora'}</h1>
          <p>
            {isRegister
              ? 'Your account and financial information stay on this device.'
              : 'Sign in to continue to your saved Personal Mode workspace.'}
          </p>
        </div>

        <form className="auth-form" onSubmit={submit} noValidate>
          {isRegister && (
            <label className="form-field" htmlFor="auth-preferred-name">
              <span>Preferred name <small>Optional</small></span>
              <span className="auth-input-wrap">
                <UserRound size={16} aria-hidden="true" />
                <input
                  id="auth-preferred-name"
                  type="text"
                  autoComplete="given-name"
                  maxLength={40}
                  disabled={loading}
                  value={preferredName}
                  onChange={(event) => {
                    setPreferredName(event.target.value)
                    setErrors((current) => ({ ...current, preferredName: '', form: '' }))
                  }}
                  aria-invalid={Boolean(errors.preferredName)}
                  aria-describedby={errors.preferredName ? 'auth-name-error' : 'auth-name-help'}
                />
              </span>
              {errors.preferredName
                ? <span id="auth-name-error" className="field-error">{errors.preferredName}</span>
                : <span id="auth-name-help" className="field-help">You can change this anytime.</span>}
            </label>
          )}

          <label className="form-field" htmlFor="auth-email">
            <span>Email address</span>
            <span className="auth-input-wrap">
              <Mail size={16} aria-hidden="true" />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                maxLength={254}
                disabled={loading}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setErrors((current) => ({ ...current, email: '', form: '' }))
                }}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'auth-email-error' : undefined}
                required
              />
            </span>
            {errors.email && <span id="auth-email-error" className="field-error">{errors.email}</span>}
          </label>

          <label className="form-field" htmlFor="auth-password">
            <span>Password</span>
            <span className="auth-input-wrap">
              <LockKeyhole size={16} aria-hidden="true" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                maxLength={1024}
                disabled={loading}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setErrors((current) => ({ ...current, password: '', confirmPassword: '', form: '' }))
                }}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'auth-password-error' : isRegister ? 'auth-password-help' : undefined}
                required
              />
              <button
                className="password-visibility-button"
                type="button"
                disabled={loading}
                onClick={() => setShowPassword((shown) => !shown)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword
                  ? <EyeOff size={16} aria-hidden="true" />
                  : <Eye size={16} aria-hidden="true" />}
              </button>
            </span>
            {errors.password
              ? <span id="auth-password-error" className="field-error">{errors.password}</span>
              : isRegister
                ? <span id="auth-password-help" className="field-help">At least 12 characters. Avoid reusing a password from another account.</span>
                : null}
          </label>

          {isRegister && (
            <label className="form-field" htmlFor="auth-confirm-password">
              <span>Confirm password</span>
              <span className="auth-input-wrap">
                <LockKeyhole size={16} aria-hidden="true" />
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  maxLength={1024}
                  disabled={loading}
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value)
                    setErrors((current) => ({ ...current, confirmPassword: '', form: '' }))
                  }}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={errors.confirmPassword ? 'auth-confirm-error' : undefined}
                  required
                />
              </span>
              {errors.confirmPassword && (
                <span id="auth-confirm-error" className="field-error">{errors.confirmPassword}</span>
              )}
            </label>
          )}

          {errors.form && <p className="auth-form-error" role="alert">{errors.form}</p>}
          {!available && (
            <p className="auth-local-note" role="status">
              Account registration and sign-in are available only in the Finora desktop app.
            </p>
          )}
          <button className="primary-button auth-submit" type="submit" disabled={loading || !available}>
            {loading ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
            {!loading && <ArrowRight size={16} aria-hidden="true" />}
          </button>
          {loading && <span className="visually-hidden" role="status">Signing in securely</span>}
        </form>

        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : 'New to Finora?'}
          <button type="button" disabled={loading} onClick={() => {
            setErrors({})
            setPassword('')
            setConfirmPassword('')
            onModeChange(isRegister ? 'login' : 'register')
          }}>
            {isRegister ? 'Log in' : 'Create account'}
          </button>
        </p>
        <p className="auth-security-note">
          <LockKeyhole size={13} aria-hidden="true" />
          Local account · no cloud sign-in or password recovery
        </p>
      </section>
    </motion.main>
  )
}
