import { ArrowLeft, ArrowRight, Check, CircleCheck, LockKeyhole, Sparkles } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useRef, useState } from 'react'
import { FINANCIAL_PRIORITY_OPTIONS } from '../data/financialPriorities'
import { createDefaultAllocations } from '../data/paycheckCategories'
import { completeOnboarding, validateFirstName } from '../lib/onboarding'
import {
  formatCents,
  parseMoneyToCents,
  validatePayday,
} from '../lib/paycheckCalculations'
import type { PaycheckPlan, PayFrequency } from '../types/paycheck'
import type { FinancialPriority, PersonalProfile } from '../types/profile'

interface OnboardingFlowProps {
  initialProfile: PersonalProfile
  existingPlans: PaycheckPlan[]
  onComplete: (profile: PersonalProfile, plans: PaycheckPlan[]) => Promise<void>
  onCancel: () => void
}

const STEPS = ['Your profile', 'Income setup', 'Financial goals'] as const

const FREQUENCIES: Array<{ value: PayFrequency; label: string }> = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Biweekly' },
  { value: 'semimonthly', label: 'Semimonthly · 1st & 15th' },
  { value: 'monthly', label: 'Monthly' },
]

export function OnboardingFlow({
  initialProfile,
  existingPlans,
  onComplete,
  onCancel,
}: OnboardingFlowProps) {
  const reduceMotion = useReducedMotion()
  const [step, setStep] = useState(0)
  const [firstName, setFirstName] = useState(initialProfile.firstName)
  const [nameError, setNameError] = useState('')
  const [amount, setAmount] = useState('')
  const [payday, setPayday] = useState('')
  const [frequency, setFrequency] = useState<PayFrequency>('weekly')
  const [incomeErrors, setIncomeErrors] = useState<{ amount?: string; payday?: string }>({})
  const [priorities, setPriorities] = useState<FinancialPriority[]>(initialProfile.priorities)
  const [completionError, setCompletionError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [paycheckDraft, setPaycheckDraft] = useState<PaycheckPlan>()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const draftIdRef = useRef<string | undefined>(undefined)
  const existingPlan = existingPlans[0]

  const finish = async (selectedPriorities = priorities) => {
    setIsSaving(true)
    setCompletionError('')
    try {
      const completion = completeOnboarding({
        firstName,
        priorities: selectedPriorities,
        existingPlans,
        paycheckDraft,
      })
      await onComplete(completion.profile, completion.paycheckPlans)
    } catch (error) {
      setCompletionError(error instanceof Error ? error.message : 'Your information could not be saved. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const continueFromProfile = () => {
    setNameError('')
    try {
      validateFirstName(firstName)
    } catch (error) {
      setNameError(error instanceof Error ? error.message : 'Enter a valid preferred name.')
      return
    }
    setStep(1)
  }

  const continueFromIncome = () => {
    if (existingPlans.length > 0) {
      setStep(2)
      return
    }

    const errors: { amount?: string; payday?: string } = {}
    let takeHomeCents = 0
    try {
      takeHomeCents = parseMoneyToCents(amount)
      if (takeHomeCents <= 0) errors.amount = 'Paycheck amount must be greater than $0.00.'
    } catch (error) {
      errors.amount = error instanceof Error ? error.message : 'Enter a valid paycheck amount.'
    }
    try {
      validatePayday(payday, frequency)
    } catch (error) {
      errors.payday = error instanceof Error ? error.message : 'Choose a valid payday.'
    }
    setIncomeErrors(errors)
    if (Object.keys(errors).length > 0) return

    draftIdRef.current ??= crypto.randomUUID()
    setPaycheckDraft({
      id: draftIdRef.current,
      takeHomeCents,
      payday,
      frequency,
      allocations: createDefaultAllocations(),
    })
    setStep(2)
  }

  const skipIncome = () => {
    setPaycheckDraft(undefined)
    setStep(2)
  }

  const togglePriority = (priority: FinancialPriority) => {
    setPriorities((current) => current.includes(priority)
      ? current.filter((value) => value !== priority)
      : [...current, priority])
  }

  const stepHeading = [
    'A little about you',
    'Make room for what matters',
    'What matters most to you?',
  ][step]

  return (
    <motion.main
      className="onboarding-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.25 }}
      aria-labelledby="onboarding-title"
    >
      <header className="onboarding-topbar">
        <div className="wordmark" aria-label="Finora AI">
          <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
          <span>finora<span className="wordmark-ai">.ai</span></span>
        </div>
        <button className="onboarding-back-link" type="button" onClick={onCancel}>
          <ArrowLeft size={15} aria-hidden="true" />
          Back to welcome
        </button>
      </header>

      <section className="onboarding-panel">
        <div className="onboarding-progress-wrap">
          <div
            className="onboarding-progress"
            role="progressbar"
            aria-label="Onboarding progress"
            aria-valuemin={1}
            aria-valuemax={STEPS.length}
            aria-valuenow={step + 1}
            aria-valuetext={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}
          >
            {STEPS.map((label, index) => (
              <span
                className={`onboarding-progress-segment${index <= step ? ' onboarding-progress-complete' : ''}`}
                key={label}
              />
            ))}
          </div>
          <div className="onboarding-step-label">
            <span>YOUR PERSONAL START</span>
            <span>STEP {step + 1} OF {STEPS.length}</span>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            className="onboarding-step"
            key={step}
            initial={{ opacity: 0, x: reduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: reduceMotion ? 0 : -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
            onAnimationComplete={() => headingRef.current?.focus()}
          >
            <div className="onboarding-heading">
              <span className="onboarding-heading-icon"><Sparkles size={17} aria-hidden="true" /></span>
              <h1 id="onboarding-title" ref={headingRef} tabIndex={-1}>{stepHeading}</h1>
              <p>
                {step === 0 && 'A preferred name makes your personal workspace feel more like yours.'}
                {step === 1 && 'Add take-home pay for a starting plan. You can change it any time.'}
                {step === 2 && 'Choose a few priorities to keep in view. These are preferences, not funded goals.'}
              </p>
            </div>

            {step === 0 && (
              <div className="onboarding-step-body">
                <label className="form-field" htmlFor="onboarding-first-name">
                  <span>Preferred first name <small>Optional</small></span>
                  <input
                    id="onboarding-first-name"
                    type="text"
                    autoComplete="given-name"
                    maxLength={40}
                    value={firstName}
                    onChange={(event) => {
                      setFirstName(event.target.value)
                      setNameError('')
                    }}
                    placeholder="What should we call you?"
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={nameError ? 'onboarding-name-error' : 'onboarding-name-help'}
                  />
                  {nameError ? (
                    <span className="field-error" id="onboarding-name-error">{nameError}</span>
                  ) : (
                    <span className="field-help" id="onboarding-name-help">
                      Your initials will be used for your in-app avatar.
                    </span>
                  )}
                </label>
                <div className="onboarding-privacy-note">
                  <LockKeyhole size={15} aria-hidden="true" />
                  Your profile is saved to this account on this device.
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="onboarding-step-body">
                {existingPlan ? (
                  <div className="onboarding-existing-plan" role="status">
                    <span className="onboarding-existing-icon"><CircleCheck size={19} aria-hidden="true" /></span>
                    <div>
                      <strong>Your paycheck plan is already set up</strong>
                      <p>
                        {formatCents(existingPlan.takeHomeCents)} · {FREQUENCIES.find(({ value }) => value === existingPlan.frequency)?.label} · payday {existingPlan.payday}
                        {existingPlans.length > 1 ? ` · ${existingPlans.length} plans total` : ''}
                      </p>
                      <small>We’ll leave your existing plans unchanged. Edit them later in Paycheck Planner.</small>
                    </div>
                  </div>
                ) : (
                  <>
                    <label className="form-field" htmlFor="onboarding-paycheck-amount">
                      <span>Take-home paycheck <small>Optional</small></span>
                      <div className="money-input-wrap">
                        <span aria-hidden="true">$</span>
                        <input
                          id="onboarding-paycheck-amount"
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          value={amount}
                          onChange={(event) => {
                            setAmount(event.target.value)
                            setIncomeErrors((current) => ({ ...current, amount: undefined }))
                          }}
                          placeholder="1,000.00"
                          aria-invalid={Boolean(incomeErrors.amount)}
                          aria-describedby={incomeErrors.amount ? 'onboarding-amount-error' : 'onboarding-amount-help'}
                        />
                      </div>
                      {incomeErrors.amount ? (
                        <span className="field-error" id="onboarding-amount-error">{incomeErrors.amount}</span>
                      ) : (
                        <span className="field-help" id="onboarding-amount-help">
                          Examples: 1000, 1000.00, or 1,000.00.
                        </span>
                      )}
                    </label>
                    <div className="onboarding-income-row">
                      <label className="form-field" htmlFor="onboarding-payday">
                        <span>Payday</span>
                        <input
                          id="onboarding-payday"
                          type="date"
                          value={payday}
                          onChange={(event) => {
                            setPayday(event.target.value)
                            setIncomeErrors((current) => ({ ...current, payday: undefined }))
                          }}
                          aria-invalid={Boolean(incomeErrors.payday)}
                          aria-describedby={incomeErrors.payday ? 'onboarding-payday-error' : undefined}
                        />
                        {incomeErrors.payday && (
                          <span className="field-error" id="onboarding-payday-error">{incomeErrors.payday}</span>
                        )}
                      </label>
                      <label className="form-field" htmlFor="onboarding-frequency">
                        <span>Pay frequency</span>
                        <select
                          id="onboarding-frequency"
                          value={frequency}
                          onChange={(event) => {
                            const nextFrequency = FREQUENCIES.find(({ value }) => value === event.target.value)?.value
                            if (nextFrequency) setFrequency(nextFrequency)
                            setIncomeErrors((current) => ({ ...current, payday: undefined }))
                          }}
                        >
                          {FREQUENCIES.map((option) => (
                            <option value={option.value} key={option.value}>{option.label}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    {frequency === 'semimonthly' && (
                      <span className="field-help onboarding-semimonthly-help">For semimonthly pay, choose the 1st or 15th.</span>
                    )}
                  </>
                )}
              </div>
            )}

            {step === 2 && (
              <fieldset className="onboarding-priorities onboarding-step-body">
                <legend className="visually-hidden">Select your financial priorities</legend>
                {FINANCIAL_PRIORITY_OPTIONS.map(({ id, label, description }) => {
                  const checked = priorities.includes(id)
                  return (
                    <label className={`onboarding-priority${checked ? ' onboarding-priority-selected' : ''}`} key={id}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePriority(id)}
                      />
                      <span className="onboarding-priority-check" aria-hidden="true">
                        {checked && <Check size={13} />}
                      </span>
                      <span className="onboarding-priority-copy">
                        <strong>{label}</strong>
                        <small>{description}</small>
                      </span>
                    </label>
                  )
                })}
              </fieldset>
            )}
          </motion.div>
        </AnimatePresence>

        {completionError && <p className="field-error onboarding-completion-error" role="alert">{completionError}</p>}

        <div className="onboarding-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => setStep((current) => Math.max(0, current - 1))}
            disabled={step === 0 || isSaving}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back
          </button>
          <div className="onboarding-action-end">
            {step === 1 && (
              <button className="onboarding-skip-button" type="button" onClick={skipIncome} disabled={isSaving}>
                Skip income setup
              </button>
            )}
            {step === 2 && (
              <button
                className="onboarding-skip-button"
                type="button"
                onClick={() => finish(initialProfile.priorities)}
                disabled={isSaving}
              >
                Skip for now
              </button>
            )}
            {step < 2 ? (
              <button
                className="primary-button"
                type="button"
                onClick={step === 0 ? continueFromProfile : continueFromIncome}
                disabled={isSaving}
              >
                Continue <ArrowRight size={15} aria-hidden="true" />
              </button>
            ) : (
              <button className="primary-button" type="button" onClick={() => finish()} disabled={isSaving}>
                {isSaving ? 'Saving…' : 'Create my workspace'}
                {!isSaving && <Check size={15} aria-hidden="true" />}
              </button>
            )}
          </div>
        </div>
        <p className="onboarding-session-note">
          <LockKeyhole size={13} aria-hidden="true" />
          Personal details are saved locally to your account on this device.
        </p>
      </section>
    </motion.main>
  )
}
