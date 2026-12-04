import { CalendarDays, Check, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { createDefaultAllocations } from '../data/paycheckCategories'
import {
  formatCentsInput,
  parseMoneyToCents,
  validatePayday,
} from '../lib/paycheckCalculations'
import type { PaycheckPlan, PayFrequency } from '../types/paycheck'

interface PaycheckFormProps {
  plan?: PaycheckPlan
  onSave: (plan: PaycheckPlan) => void
  onCancel: () => void
}

const FREQUENCIES: Array<{ value: PayFrequency; label: string }> = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Biweekly' },
  { value: 'semimonthly', label: 'Semimonthly · 1st & 15th' },
  { value: 'monthly', label: 'Monthly' },
]

export function PaycheckForm({ plan, onSave, onCancel }: PaycheckFormProps) {
  const [amount, setAmount] = useState(
    plan ? formatCentsInput(plan.takeHomeCents) : '',
  )
  const [payday, setPayday] = useState(plan?.payday ?? '')
  const [frequency, setFrequency] = useState<PayFrequency>(plan?.frequency ?? 'weekly')
  const [errors, setErrors] = useState<{ amount?: string; payday?: string }>({})

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: { amount?: string; payday?: string } = {}
    let takeHomeCents = 0

    try {
      takeHomeCents = parseMoneyToCents(amount)
      if (takeHomeCents <= 0) {
        nextErrors.amount = 'Paycheck amount must be greater than $0.00.'
      }
    } catch (error) {
      nextErrors.amount = error instanceof Error ? error.message : 'Enter a valid amount.'
    }

    try {
      validatePayday(payday, frequency)
    } catch (error) {
      nextErrors.payday = error instanceof Error ? error.message : 'Choose a valid payday.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onSave({
      id: plan?.id ?? crypto.randomUUID(),
      takeHomeCents,
      payday,
      frequency,
      allocations: plan?.allocations ?? createDefaultAllocations(),
    })
  }

  return (
    <section className="surface-card paycheck-form-card" aria-labelledby="paycheck-form-title">
      <div className="panel-heading paycheck-form-heading">
        <div>
          <span className="panel-kicker">{plan ? 'UPDATE YOUR PLAN' : 'START WITH TAKE-HOME PAY'}</span>
          <h2 id="paycheck-form-title">{plan ? 'Edit paycheck details' : 'Add a paycheck'}</h2>
        </div>
        <button className="icon-button" type="button" onClick={onCancel} aria-label="Close paycheck form">
          <X size={17} aria-hidden="true" />
        </button>
      </div>
      <form className="paycheck-form" onSubmit={submit} noValidate>
        <label className="form-field">
          <span>Take-home paycheck</span>
          <div className="money-input-wrap">
            <span aria-hidden="true">$</span>
            <input
              autoFocus
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value)
                setErrors((current) => ({ ...current, amount: undefined }))
              }}
              placeholder="2500.00"
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? 'paycheck-amount-error' : 'paycheck-amount-help'}
            />
          </div>
          {errors.amount ? (
            <span className="field-error" id="paycheck-amount-error">{errors.amount}</span>
          ) : (
            <span className="field-help" id="paycheck-amount-help">
              Enter the amount that lands in your account, up to $99,999,999.99.
            </span>
          )}
        </label>
        <label className="form-field">
          <span>Payday</span>
          <span className="date-input-wrap">
            <CalendarDays size={16} aria-hidden="true" />
            <input
              type="date"
              value={payday}
              onChange={(event) => {
                setPayday(event.target.value)
                setErrors((current) => ({ ...current, payday: undefined }))
              }}
              aria-invalid={Boolean(errors.payday)}
              aria-describedby={errors.payday ? 'paycheck-payday-error' : 'paycheck-payday-help'}
            />
          </span>
          {errors.payday ? (
            <span className="field-error" id="paycheck-payday-error">{errors.payday}</span>
          ) : (
            <span className="field-help" id="paycheck-payday-help">
              For semimonthly schedules, choose the 1st or 15th.
            </span>
          )}
        </label>
        <label className="form-field">
          <span>Pay frequency</span>
          <select
            value={frequency}
            onChange={(event) => {
              const nextFrequency = FREQUENCIES.find(
                (option) => option.value === event.target.value,
              )?.value
              if (nextFrequency) setFrequency(nextFrequency)
              setErrors((current) => ({ ...current, payday: undefined }))
            }}
          >
            {FREQUENCIES.map((option) => (
              <option value={option.value} key={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <div className="paycheck-form-actions">
          <button className="secondary-button" type="button" onClick={onCancel}>Cancel</button>
          <button className="primary-button" type="submit">
            <Check size={16} aria-hidden="true" />
            {plan ? 'Save changes' : 'Create plan'}
          </button>
        </div>
      </form>
    </section>
  )
}
