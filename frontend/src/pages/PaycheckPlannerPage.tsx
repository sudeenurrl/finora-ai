import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CirclePlus,
  Pencil,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { PaycheckAllocationChart } from '../components/PaycheckAllocationChart'
import { PaycheckForm } from '../components/PaycheckForm'
import {
  calculatePaycheckSummary,
  estimateAverageMonthlyIncomeCents,
  formatCents,
  formatCentsInput,
  getCurrentPayPeriodIndex,
  getPayPeriodAtIndex,
  parseMoneyToCents,
  validateCategoryName,
} from '../lib/paycheckCalculations'
import type { BudgetAllocation, PaycheckPlan } from '../types/paycheck'

interface PaycheckPlannerPageProps {
  plans: PaycheckPlan[]
  saveStatus: 'saved' | 'saving' | 'error'
  onSavePlan: (plan: PaycheckPlan) => void
  onUpdatePlan: (plan: PaycheckPlan) => void
  onDeletePlan: (planId: string) => void
}

const MAX_ALLOCATIONS = 25

export function PaycheckPlannerPage({
  plans,
  saveStatus,
  onSavePlan,
  onUpdatePlan,
  onDeletePlan,
}: PaycheckPlannerPageProps) {
  const [selectedPlanId, setSelectedPlanId] = useState(plans[0]?.id ?? '')
  const [periodOffset, setPeriodOffset] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editingPlan, setEditingPlan] = useState<PaycheckPlan | undefined>()
  const [customName, setCustomName] = useState('')
  const [customAmount, setCustomAmount] = useState('')
  const [customError, setCustomError] = useState('')
  const [amountDrafts, setAmountDrafts] = useState<Record<string, string>>({})
  const [amountErrors, setAmountErrors] = useState<Record<string, string>>({})
  const [nameDrafts, setNameDrafts] = useState<Record<string, string>>({})
  const [nameErrors, setNameErrors] = useState<Record<string, string>>({})
  const reduceMotion = useReducedMotion()
  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId)
  const now = new Date()
  const localToday = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))

  useEffect(() => {
    if (!selectedPlan && plans.length > 0) {
      setSelectedPlanId(plans[0]?.id ?? '')
      setPeriodOffset(0)
    }
  }, [plans, selectedPlan])

  const periodIndex = selectedPlan
    ? getCurrentPayPeriodIndex(selectedPlan.payday, selectedPlan.frequency, localToday) + periodOffset
    : 0
  const payPeriod = selectedPlan
    ? getPayPeriodAtIndex(selectedPlan.payday, selectedPlan.frequency, periodIndex)
    : undefined
  const summary = selectedPlan
    ? calculatePaycheckSummary(selectedPlan.takeHomeCents, selectedPlan.allocations)
    : undefined
  const estimatedMonthlyIncome = selectedPlan
    ? estimateAverageMonthlyIncomeCents(selectedPlan.takeHomeCents, selectedPlan.frequency)
    : 0
  const chartAllocations = useMemo(
    () => selectedPlan?.allocations ?? [],
    [selectedPlan],
  )

  const handleSave = (plan: PaycheckPlan) => {
    onSavePlan(plan)
    setSelectedPlanId(plan.id)
    setPeriodOffset(0)
    setShowForm(false)
    setEditingPlan(undefined)
  }

  const startEditing = () => {
    if (!selectedPlan) return
    setEditingPlan(selectedPlan)
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingPlan(undefined)
  }

  const updateAllocation = (
    allocationId: string,
    changes: Partial<BudgetAllocation>,
  ) => {
    if (!selectedPlan) return
    onUpdatePlan({
      ...selectedPlan,
      allocations: selectedPlan.allocations.map((allocation) =>
        allocation.id === allocationId ? { ...allocation, ...changes } : allocation,
      ),
    })
  }

  const changeAllocationAmount = (allocation: BudgetAllocation, value: string) => {
    if (!selectedPlan) return
    const key = `${selectedPlan.id}:${allocation.id}`
    setAmountDrafts((drafts) => ({ ...drafts, [key]: value }))
    try {
      const amountCents = parseMoneyToCents(value)
      updateAllocation(allocation.id, { amountCents })
      setAmountErrors((errors) => {
        const next = { ...errors }
        delete next[key]
        return next
      })
    } catch (error) {
      setAmountErrors((errors) => ({
        ...errors,
        [key]: error instanceof Error ? error.message : 'Enter a valid amount.',
      }))
    }
  }

  const addCustomAllocation = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedPlan) return
    if (selectedPlan.allocations.length >= MAX_ALLOCATIONS) {
      setCustomError(`A paycheck plan can have up to ${MAX_ALLOCATIONS} categories.`)
      return
    }

    try {
      const name = validateCategoryName(
        customName,
        selectedPlan.allocations.map((allocation) => allocation.name),
      )
      const amountCents = parseMoneyToCents(customAmount)
      const allocation: BudgetAllocation = {
        id: crypto.randomUUID(),
        category: 'custom',
        name,
        amountCents,
      }
      onUpdatePlan({
        ...selectedPlan,
        allocations: [...selectedPlan.allocations, allocation],
      })
      setCustomName('')
      setCustomAmount('')
      setCustomError('')
    } catch (error) {
      setCustomError(error instanceof Error ? error.message : 'Check the category details.')
    }
  }

  const removeAllocation = (allocation: BudgetAllocation) => {
    if (!selectedPlan) return
    if (!window.confirm(`Remove "${allocation.name}" from this paycheck plan?`)) return
    onUpdatePlan({
      ...selectedPlan,
      allocations: selectedPlan.allocations.filter((item) => item.id !== allocation.id),
    })
  }

  const changeAllocationName = (allocation: BudgetAllocation, value: string) => {
    if (!selectedPlan || allocation.category !== 'custom') return
    const key = `${selectedPlan.id}:${allocation.id}`
    setNameDrafts((drafts) => ({ ...drafts, [key]: value }))
    try {
      const name = validateCategoryName(
        value,
        selectedPlan.allocations
          .filter((item) => item.id !== allocation.id)
          .map((item) => item.name),
      )
      updateAllocation(allocation.id, { name })
      setNameErrors((errors) => {
        const next = { ...errors }
        delete next[key]
        return next
      })
    } catch (error) {
      setNameErrors((errors) => ({
        ...errors,
        [key]: error instanceof Error ? error.message : 'Enter a valid category name.',
      }))
    }
  }

  const changePlan = (planId: string) => {
    setSelectedPlanId(planId)
    setPeriodOffset(0)
    setAmountDrafts({})
    setAmountErrors({})
    setNameDrafts({})
    setNameErrors({})
  }

  const deletePlan = () => {
    if (!selectedPlan) return
    if (!window.confirm('Delete this paycheck plan and its allocation categories?')) return
    onDeletePlan(selectedPlan.id)
    setSelectedPlanId('')
    setPeriodOffset(0)
    setShowForm(false)
    setEditingPlan(undefined)
    setAmountDrafts({})
    setAmountErrors({})
    setNameDrafts({})
    setNameErrors({})
  }

  return (
    <motion.div
      className="page-content detail-page paycheck-planner-page"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.24 }}
    >
      <div className="paycheck-page-intro">
        <div>
          <p>Give every dollar a thoughtful place before payday.</p>
          <span>Planned allocations are a guide, not completed transactions.</span>
        </div>
        <span className="memory-note">
          <Wallet size={14} aria-hidden="true" />
          {saveStatus === 'saving'
            ? 'Saving changes…'
            : saveStatus === 'error'
              ? 'Save failed · try again'
              : 'Saved on this device'}
        </span>
      </div>

      <div className="planner-toolbar">
        {plans.length > 0 && (
          <div className="paycheck-plan-tabs" role="group" aria-label="Paycheck plans">
            {plans.map((plan, index) => (
              <button
                className={`paycheck-plan-tab${plan.id === selectedPlanId ? ' paycheck-plan-tab-active' : ''}`}
                key={plan.id}
                type="button"
                aria-pressed={plan.id === selectedPlanId}
                onClick={() => changePlan(plan.id)}
              >
                Paycheck {index + 1}
                <span>{formatCents(plan.takeHomeCents)}</span>
              </button>
            ))}
          </div>
        )}
        <button
          className="primary-button add-paycheck-button"
          type="button"
          onClick={() => {
            setEditingPlan(undefined)
            setShowForm(true)
          }}
        >
          <Plus size={16} aria-hidden="true" />
          Add Paycheck
        </button>
      </div>

      {showForm && (
        <div className="paycheck-form-panel">
          <PaycheckForm
            key={editingPlan?.id ?? 'new'}
            plan={editingPlan}
            onSave={handleSave}
            onCancel={closeForm}
          />
        </div>
      )}

      {plans.length === 0 && !showForm ? (
        <section className="paycheck-empty-state surface-card">
          <span className="paycheck-empty-icon"><CalendarDays size={23} aria-hidden="true" /></span>
          <span className="panel-kicker">YOUR PLAN STARTS HERE</span>
          <h2>No paycheck plans yet</h2>
          <p>
            Add your take-home pay, payday, and schedule. We&apos;ll start with an
            empty personal plan — no demo finances are used here.
          </p>
          <button className="primary-button" type="button" onClick={() => setShowForm(true)}>
            <CirclePlus size={16} aria-hidden="true" />
            Add your first paycheck
          </button>
          <small>Your personal information is stored locally in your account on this device.</small>
        </section>
      ) : selectedPlan && payPeriod && summary ? (
        <>
          <section className="pay-period-toolbar" aria-label="Pay period navigation">
            <div className="pay-period-label">
              <CalendarDays size={17} aria-hidden="true" />
              <div>
                <strong>{formatPeriod(payPeriod.startDate, payPeriod.endDate)}</strong>
                <span>
                  {periodOffset === 0 ? 'Current pay period' : 'Previous pay period'} · payday {formatDate(payPeriod.payday)}
                </span>
              </div>
            </div>
            <div className="pay-period-actions">
              <button
                className="icon-button"
                type="button"
                onClick={() => setPeriodOffset((offset) => offset - 1)}
                aria-label="View previous pay period"
              >
                <ArrowLeft size={16} aria-hidden="true" />
              </button>
              {periodOffset < 0 && (
                <button className="secondary-button current-period-button" type="button" onClick={() => setPeriodOffset(0)}>
                  Current
                </button>
              )}
              <button
                className="icon-button"
                type="button"
                onClick={() => setPeriodOffset((offset) => Math.min(0, offset + 1))}
                aria-label="View next pay period"
                disabled={periodOffset >= 0}
              >
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              <button className="secondary-button edit-paycheck-button" type="button" onClick={startEditing}>
                <Pencil size={14} aria-hidden="true" />
                Edit paycheck
              </button>
              <button className="icon-button delete-plan-button" type="button" onClick={deletePlan} aria-label="Delete paycheck plan">
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </div>
          </section>

          <section className="paycheck-summary-grid" aria-label="Paycheck allocation summary">
            <SummaryCard label="Take-home income" value={formatCents(summary.totalIncomeCents)} note="This paycheck" accent="violet" />
            <SummaryCard label="Planned allocations" value={formatCents(summary.totalAllocatedCents)} note="Not actual spending" accent="cyan" />
            <SummaryCard
              label="Remaining"
              value={formatCents(summary.remainingCents)}
              note={summary.isOverAllocated ? 'Over planned' : 'Unallocated'}
              accent={summary.isOverAllocated ? 'warning' : 'mint'}
              negative={summary.isOverAllocated}
            />
            <SummaryCard label="Planned savings" value={formatCents(summary.plannedSavingsCents)} note={`${summary.savingsPercentage.toFixed(1)}% of this paycheck`} accent="violet" />
            <SummaryCard label="Avg. monthly income" value={formatCents(estimatedMonthlyIncome)} note={`Estimated from ${frequencyLabel(selectedPlan.frequency)} pay`} accent="neutral" />
          </section>

          {summary.isOverAllocated && (
            <div className="over-allocation-warning" role="alert">
              <AlertTriangle size={18} aria-hidden="true" />
              <span>
                Your plan is over by <strong>{formatCents(summary.overAllocatedCents)}</strong>.
                Adjust allocations to bring them within take-home pay.
              </span>
            </div>
          )}

          <div className="paycheck-workspace-grid">
            <section className="surface-card allocation-editor-card">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">MAKE A PLAN</span>
                  <h2>Where this paycheck goes</h2>
                </div>
                <span className="planned-label">PLANNED · NOT SPENT</span>
              </div>
              <p className="allocation-intro">
                Enter a planned amount for each category. Savings remains separate from spending.
                Invalid entries stay flagged and are not applied until corrected.
              </p>
              <div className="allocation-list">
                {selectedPlan.allocations.map((allocation) => {
                  const key = `${selectedPlan.id}:${allocation.id}`
                  const amount = Math.min(
                    (allocation.amountCents / Math.max(selectedPlan.takeHomeCents, 1)) * 100,
                    100,
                  )
                  return (
                    <div className="allocation-row" key={allocation.id}>
                      <div className={`allocation-marker allocation-marker-${allocation.category}`} aria-hidden="true" />
                      <div className="allocation-detail">
                        {allocation.category === 'custom' ? (
                          <input
                            className="allocation-name-input"
                            type="text"
                            value={nameDrafts[key] ?? allocation.name}
                            aria-label={`Edit ${allocation.name} category name`}
                            aria-invalid={Boolean(nameErrors[key])}
                            onChange={(event) => changeAllocationName(allocation, event.target.value)}
                            onBlur={() => {
                              setNameDrafts((drafts) => {
                                const next = { ...drafts }
                                delete next[key]
                                return next
                              })
                            }}
                          />
                        ) : (
                          <strong>{allocation.name}</strong>
                        )}
                        {nameErrors[key] && <span className="field-error">{nameErrors[key]}</span>}
                        <div
                          className={`allocation-progress${allocation.category === 'savings' ? ' allocation-progress-savings' : ''}`}
                          role="progressbar"
                          aria-label={`${allocation.name} allocation share`}
                          aria-valuenow={Math.min(allocation.amountCents, selectedPlan.takeHomeCents)}
                          aria-valuemin={0}
                          aria-valuemax={selectedPlan.takeHomeCents}
                        >
                          <motion.span
                            initial={{ width: reduceMotion ? `${amount}%` : 0 }}
                            animate={{ width: `${amount}%` }}
                            transition={{ duration: reduceMotion ? 0 : 0.3 }}
                          />
                        </div>
                      </div>
                      <label className="allocation-amount-wrap">
                        <span className="sr-only">{allocation.name} planned amount</span>
                        <span>$</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          value={amountDrafts[key] ?? formatCentsInput(allocation.amountCents)}
                          aria-invalid={Boolean(amountErrors[key])}
                          aria-describedby={amountErrors[key] ? `allocation-error-${allocation.id}` : undefined}
                          onChange={(event) => changeAllocationAmount(allocation, event.target.value)}
                          onBlur={() => {
                            setAmountDrafts((drafts) => {
                              const next = { ...drafts }
                              delete next[key]
                              return next
                            })
                          }}
                        />
                      </label>
                      <button
                        className="allocation-remove-button"
                        type="button"
                        onClick={() => removeAllocation(allocation)}
                        aria-label={`Remove ${allocation.name} allocation`}
                        title={`Remove ${allocation.name}`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                      {amountErrors[key] && (
                        <span className="allocation-field-error" id={`allocation-error-${allocation.id}`} role="alert">
                          {amountErrors[key]}
                        </span>
                      )}
                    </div>
                  )
                })}
                {selectedPlan.allocations.length === 0 && (
                  <p className="no-allocations-note">No allocation categories yet. Add one below to start planning.</p>
                )}
              </div>
              <form className="add-allocation-form" onSubmit={addCustomAllocation}>
                <label className="form-field custom-category-field">
                  <span className="sr-only">New custom category name</span>
                  <input
                    type="text"
                    value={customName}
                    onChange={(event) => {
                      setCustomName(event.target.value)
                      setCustomError('')
                    }}
                    placeholder="Custom category"
                    maxLength={30}
                    aria-label="Custom category name"
                  />
                </label>
                <label className="form-field custom-amount-field">
                  <span className="sr-only">New custom category amount</span>
                  <span className="money-input-wrap compact-money-input">
                    <span aria-hidden="true">$</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={customAmount}
                      onChange={(event) => {
                        setCustomAmount(event.target.value)
                        setCustomError('')
                      }}
                      placeholder="0.00"
                      aria-label="Custom category amount"
                    />
                  </span>
                </label>
                <button
                  className="secondary-button add-category-button"
                  type="submit"
                  disabled={selectedPlan.allocations.length >= MAX_ALLOCATIONS}
                >
                  <Plus size={14} aria-hidden="true" />
                  Add category
                </button>
                {customError && <span className="field-error custom-category-error" role="alert">{customError}</span>}
              </form>
              <div className="allocation-total-row">
                <span>Total allocated</span>
                <strong>{formatCents(summary.totalAllocatedCents)}</strong>
              </div>
            </section>

            <div className="paycheck-side-column">
              <PaycheckAllocationChart
                allocations={chartAllocations}
                allocatedCents={summary.totalAllocatedCents}
                paycheckCents={summary.totalIncomeCents}
              />
              <section className="surface-card paycheck-info-card">
                <span className="panel-kicker">PAYCHECK DETAILS</span>
                <div><span>Take-home</span><strong>{formatCents(selectedPlan.takeHomeCents)}</strong></div>
                <div><span>Pay frequency</span><strong>{frequencyLabel(selectedPlan.frequency)}</strong></div>
                <div><span>Next scheduled payday</span><strong>{formatDate(selectedPlan.payday)}</strong></div>
                <div><span>Average monthly income</span><strong>{formatCents(estimatedMonthlyIncome)}</strong></div>
                <p>Planning projections repeat for each pay period. They are not imported or completed transactions.</p>
              </section>
            </div>
          </div>
          <p className="paycheck-data-footnote">
            Personal plans are saved to your local account. Database writes are not encrypted at rest.
          </p>
        </>
      ) : null}
    </motion.div>
  )
}

function SummaryCard({
  label,
  value,
  note,
  accent,
  negative = false,
}: {
  label: string
  value: string
  note: string
  accent: string
  negative?: boolean
}) {
  return (
    <article className={`paycheck-summary-card summary-${accent}${negative ? ' summary-negative' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  )
}

function formatPeriod(startDate: string, endDate: string): string {
  return `${formatDate(startDate)} – ${formatDate(endDate)}`
}

function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T12:00:00.000Z`))
}

function frequencyLabel(frequency: PaycheckPlan['frequency']): string {
  return {
    weekly: 'Weekly',
    biweekly: 'Biweekly',
    semimonthly: 'Semimonthly',
    monthly: 'Monthly',
  }[frequency]
}
