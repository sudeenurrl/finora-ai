import { ArrowUpRight, CirclePlus, Pencil, ShieldCheck } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { PaycheckAllocationChart } from '../components/PaycheckAllocationChart'
import { FINANCIAL_PRIORITY_OPTIONS } from '../data/financialPriorities'
import { getAvatarInitials } from '../lib/onboarding'
import {
  calculatePlansSummary,
  formatCents,
  scalePaycheckCents,
} from '../lib/paycheckCalculations'
import type { BudgetAllocation, FinancialView, PaycheckPlan } from '../types/paycheck'
import type { PersonalProfile } from '../types/profile'

interface PersonalOverviewPageProps {
  plans: PaycheckPlan[]
  profile: PersonalProfile
  saveStatus: 'saved' | 'saving' | 'error'
  onAddPaycheck: () => void
  onEditProfile: () => void
}

export function PersonalOverviewPage({
  plans,
  profile,
  saveStatus,
  onAddPaycheck,
  onEditProfile,
}: PersonalOverviewPageProps) {
  const [view, setView] = useState<FinancialView>('weekly')
  const reduceMotion = useReducedMotion()
  const summary = calculatePlansSummary(plans, view)
  const monthlySummary = calculatePlansSummary(plans, 'monthly')
  const chartAllocations = aggregateAllocations(plans, view)

  return (
    <motion.div
      className="page-content detail-page personal-overview-page"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.24 }}
    >
      <div className="personal-overview-heading">
        <div className="personal-overview-identity">
          <div className="personal-profile-avatar" role="img" aria-label={`Avatar initials: ${getAvatarInitials(profile.firstName)}`}>
            {getAvatarInitials(profile.firstName)}
          </div>
          <div className="personal-overview-identity-copy">
            <h2>{profile.firstName ? `Good to see you, ${profile.firstName}` : 'Your personal overview'}</h2>
            <p>Your finances, built from the information you choose to enter.</p>
            <span className="personal-overview-session-note">
              <ShieldCheck size={14} aria-hidden="true" />
              {saveStatus === 'saving'
                ? 'Saving local changes…'
                : saveStatus === 'error'
                  ? 'Save failed — changes may not be stored.'
                  : 'Personal data is saved on this device.'}
            </span>
          </div>
        </div>
        <button className="primary-button" type="button" onClick={onAddPaycheck}>
          <CirclePlus size={16} aria-hidden="true" />
          Add Paycheck
        </button>
      </div>

      <section className="personal-priorities-strip" aria-label="Personal financial priorities">
        <div>
          <span className="panel-kicker">YOUR PRIORITIES</span>
          <small>Preferences only · not funded goals or completed transactions</small>
        </div>
        <div className="personal-priority-chips">
          {profile.priorities.length > 0 ? profile.priorities.map((priority) => {
            const option = FINANCIAL_PRIORITY_OPTIONS.find(({ id }) => id === priority)
            return option ? <span className="personal-priority-chip" key={priority}>{option.label}</span> : null
          }) : <span className="personal-no-priorities">No priorities selected yet</span>}
        </div>
        <button className="personal-edit-profile-button" type="button" onClick={onEditProfile}>
          <Pencil size={13} aria-hidden="true" /> Edit profile
        </button>
      </section>

      <div className="financial-view-toggle" role="group" aria-label="Financial summary period">
        <span>View summary</span>
        {(['weekly', 'monthly'] as const).map((period) => (
          <button
            className={view === period ? 'financial-view-active' : ''}
            key={period}
            type="button"
            onClick={() => setView(period)}
            aria-pressed={view === period}
          >
            {period === 'weekly' ? 'Weekly' : 'Monthly'}
          </button>
        ))}
      </div>

      {plans.length === 0 ? (
        <section className="personal-overview-empty surface-card">
          <span className="paycheck-empty-icon"><CirclePlus size={22} aria-hidden="true" /></span>
          <span className="panel-kicker">A PERSONAL STARTING POINT</span>
          <h2>No personal finances entered yet</h2>
          <p>
            Add your first take-home paycheck to see estimated income and a plan
            for your money. Personal Mode does not contain fictional balances or transactions.
          </p>
          <button className="primary-button" type="button" onClick={onAddPaycheck}>
            <CirclePlus size={16} aria-hidden="true" />
            Plan a paycheck
          </button>
        </section>
      ) : (
        <>
          <div className="personal-view-context">
            {view === 'weekly'
              ? 'Weekly averages · recurring paychecks are converted to a weekly estimate.'
              : 'Monthly averages · recurring paychecks are converted to an estimated monthly income.'}
            <span>Planned amounts only · no completed transactions are connected.</span>
          </div>
          <section className="personal-summary-grid" aria-label={`${view} personal plan summary`}>
            <PersonalSummaryCard
              label={view === 'weekly' ? 'Estimated weekly income' : 'Estimated monthly income'}
              amount={summary.totalIncomeCents}
              footnote="From your pay schedule"
              accent="violet"
            />
            <PersonalSummaryCard
              label="Planned allocations"
              amount={summary.totalAllocatedCents}
              footnote="Not actual spending"
              accent="cyan"
            />
            <PersonalSummaryCard
              label="Unallocated"
              amount={summary.remainingCents}
              footnote={summary.isOverAllocated ? 'Your plans exceed income' : 'Available to plan'}
              accent={summary.isOverAllocated ? 'warning' : 'mint'}
              negative={summary.isOverAllocated}
            />
            <PersonalSummaryCard
              label="Planned savings"
              amount={summary.plannedSavingsCents}
              footnote={`${summary.savingsPercentage.toFixed(1)}% of planned income`}
              accent="violet"
            />
          </section>
          {summary.isOverAllocated && (
            <div className="over-allocation-warning" role="status">
              <span>
                Your personal plan allocates more than its estimated {view} income.
                Review the allocation amounts in Paycheck Planner.
              </span>
              <button type="button" onClick={onAddPaycheck}>Review plan <ArrowUpRight size={14} /></button>
            </div>
          )}
          <div className="personal-overview-grid">
            <PaycheckAllocationChart
              allocations={chartAllocations}
              allocatedCents={summary.totalAllocatedCents}
              paycheckCents={summary.totalIncomeCents}
            />
            <section className="surface-card actuals-empty-card">
              <span className="panel-kicker">ACTUALS</span>
              <h2>No completed transactions</h2>
              <p>
                This planner tracks what you intend to do, not what has happened.
                Planned savings are not included as account balances or actual spending.
              </p>
              <div className="actuals-empty-divider" />
              <span>Actual balance <strong>Not connected</strong></span>
              <span>Actual spending <strong>Not tracked</strong></span>
            </section>
          </div>
          <section className="monthly-estimate-note">
            <span>ESTIMATED MONTHLY TAKE-HOME</span>
            <strong>{formatCents(monthlySummary.totalIncomeCents)}</strong>
            <small>A recurring-income estimate based on your selected pay frequencies.</small>
          </section>
        </>
      )}
      <p className="personal-session-footnote">
        Personal information is stored in this device’s local database, which is not encrypted at rest.
      </p>
    </motion.div>
  )
}

function PersonalSummaryCard({
  label,
  amount,
  footnote,
  accent,
  negative = false,
}: {
  label: string
  amount: number
  footnote: string
  accent: string
  negative?: boolean
}) {
  return (
    <article className={`paycheck-summary-card summary-${accent}${negative ? ' summary-negative' : ''}`}>
      <span>{label}</span>
      <strong>{formatCents(amount)}</strong>
      <small>{footnote}</small>
    </article>
  )
}

function aggregateAllocations(
  plans: PaycheckPlan[],
  view: FinancialView,
): BudgetAllocation[] {
  const grouped = new Map<string, BudgetAllocation>()
  for (const plan of plans) {
    for (const allocation of plan.allocations) {
      const key = `${allocation.category}:${allocation.name.toLocaleLowerCase()}`
      const existing = grouped.get(key)
      const amountCents = scalePaycheckCents(allocation.amountCents, plan.frequency, view)
      if (existing) {
        existing.amountCents += amountCents
      } else {
        grouped.set(key, { ...allocation, amountCents })
      }
    }
  }
  return [...grouped.values()]
}
