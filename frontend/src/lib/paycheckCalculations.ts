import type {
  BudgetAllocation,
  FinancialView,
  PaycheckPlan,
  PaycheckSummary,
  PayFrequency,
  PayPeriod,
} from '../types/paycheck'

export const MAX_AMOUNT_CENTS = 9_999_999_999
const DAY_IN_MILLISECONDS = 86_400_000

const PAY_PERIODS_PER_YEAR: Record<PayFrequency, number> = {
  weekly: 52,
  biweekly: 26,
  semimonthly: 24,
  monthly: 12,
}

const MONEY_PATTERN = /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const CATEGORY_NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} &'’-]{0,29}$/u

export function parseMoneyToCents(input: string): number {
  const value = input.trim()
  if (!value) {
    throw new Error('Enter an amount.')
  }
  if (!MONEY_PATTERN.test(value)) {
    throw new Error('Use digits and up to two decimal places (for example, 1250.00).')
  }

  const [wholePart = '', fractionalPart = ''] = value.replaceAll(',', '').split('.')
  if (wholePart.length > 8) {
    throw new Error('The amount is too large.')
  }
  const cents = Number(wholePart) * 100 + Number(fractionalPart.padEnd(2, '0'))
  if (!Number.isSafeInteger(cents) || cents > MAX_AMOUNT_CENTS) {
    throw new Error('The amount is too large.')
  }
  return cents
}

export function formatCents(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

export function formatCentsInput(cents: number): string {
  const dollars = Math.floor(cents / 100)
  const remainder = cents % 100
  return `${dollars}.${String(remainder).padStart(2, '0')}`
}

export function validatePayday(
  payday: string,
  frequency: PayFrequency,
): string {
  if (!DATE_PATTERN.test(payday)) {
    throw new Error('Choose a valid payday.')
  }
  const date = parseDate(payday)
  if (!date) {
    throw new Error('Choose a valid payday.')
  }
  if (frequency === 'semimonthly' && date.getUTCDate() !== 1 && date.getUTCDate() !== 15) {
    throw new Error('For semimonthly pay, choose the 1st or 15th.')
  }
  return payday
}

export function validateCategoryName(
  input: string,
  existingNames: string[] = [],
): string {
  const name = input.trim()
  if (!name) {
    throw new Error('Enter a category name.')
  }
  if (!CATEGORY_NAME_PATTERN.test(name)) {
    throw new Error('Use 1–30 letters, numbers, spaces, apostrophes, or hyphens.')
  }
  if (existingNames.some((existing) => existing.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    throw new Error('That category already exists.')
  }
  return name
}

export function calculatePaycheckSummary(
  takeHomeCents: number,
  allocations: BudgetAllocation[],
): PaycheckSummary {
  const totalAllocatedCents = allocations.reduce(
    (total, allocation) => total + allocation.amountCents,
    0,
  )
  const plannedSavingsCents = allocations
    .filter((allocation) => allocation.category === 'savings')
    .reduce((total, allocation) => total + allocation.amountCents, 0)
  const remainingCents = takeHomeCents - totalAllocatedCents
  const savingsPercentage = takeHomeCents === 0
    ? 0
    : Math.round((plannedSavingsCents / takeHomeCents) * 10_000) / 100

  return {
    totalIncomeCents: takeHomeCents,
    totalAllocatedCents,
    remainingCents,
    plannedSavingsCents,
    savingsPercentage,
    isOverAllocated: remainingCents < 0,
    overAllocatedCents: Math.max(0, -remainingCents),
  }
}

export function estimateAverageMonthlyIncomeCents(
  takeHomeCents: number,
  frequency: PayFrequency,
): number {
  return Math.round((takeHomeCents * PAY_PERIODS_PER_YEAR[frequency]) / 12)
}

export function scalePaycheckCents(
  cents: number,
  frequency: PayFrequency,
  view: FinancialView,
): number {
  const periods = PAY_PERIODS_PER_YEAR[frequency]
  return view === 'monthly'
    ? Math.round((cents * periods) / 12)
    : Math.round((cents * periods) / 52)
}

export function calculatePlansSummary(
  plans: PaycheckPlan[],
  view: FinancialView,
): PaycheckSummary {
  const totalIncomeCents = plans.reduce(
    (total, plan) => total + scalePaycheckCents(plan.takeHomeCents, plan.frequency, view),
    0,
  )
  const totalAllocatedCents = plans.reduce(
    (total, plan) =>
      total +
      plan.allocations.reduce(
        (allocationTotal, allocation) =>
          allocationTotal + scalePaycheckCents(allocation.amountCents, plan.frequency, view),
        0,
      ),
    0,
  )
  const plannedSavingsCents = plans.reduce(
    (total, plan) =>
      total +
      plan.allocations
        .filter((allocation) => allocation.category === 'savings')
        .reduce(
          (allocationTotal, allocation) =>
            allocationTotal + scalePaycheckCents(allocation.amountCents, plan.frequency, view),
          0,
        ),
    0,
  )
  const remainingCents = totalIncomeCents - totalAllocatedCents

  return {
    totalIncomeCents,
    totalAllocatedCents,
    remainingCents,
    plannedSavingsCents,
    savingsPercentage: totalIncomeCents === 0
      ? 0
      : Math.round((plannedSavingsCents / totalIncomeCents) * 10_000) / 100,
    isOverAllocated: remainingCents < 0,
    overAllocatedCents: Math.max(0, -remainingCents),
  }
}

export function getCurrentPayPeriodIndex(
  payday: string,
  frequency: PayFrequency,
  referenceDate = new Date(),
): number {
  const anchor = parseDate(payday)
  if (!anchor) {
    throw new Error('Choose a valid payday.')
  }
  const reference = new Date(Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
  ))

  if (frequency === 'weekly' || frequency === 'biweekly') {
    const intervalDays = frequency === 'weekly' ? 7 : 14
    const difference = Math.floor((reference.getTime() - anchor.getTime()) / DAY_IN_MILLISECONDS)
    return Math.ceil(difference / intervalDays)
  }

  const monthDifference =
    (reference.getUTCFullYear() - anchor.getUTCFullYear()) * 12 +
    reference.getUTCMonth() -
    anchor.getUTCMonth()

  if (frequency === 'monthly') {
    const thisMonthPayday = dateInMonth(anchor, monthDifference)
    return thisMonthPayday.getTime() >= reference.getTime()
      ? monthDifference
      : monthDifference + 1
  }

  const referenceMonth = reference.getUTCFullYear() * 12 + reference.getUTCMonth()
  const referenceSlot = reference.getUTCDate() === 1
    ? referenceMonth * 2
    : reference.getUTCDate() <= 15
      ? referenceMonth * 2 + 1
      : (referenceMonth + 1) * 2
  const anchorMonth = anchor.getUTCFullYear() * 12 + anchor.getUTCMonth()
  const anchorSlot = anchor.getUTCDate() === 15 ? 1 : 0
  return referenceSlot - (anchorMonth * 2 + anchorSlot)
}

export function getPayPeriodAtIndex(
  payday: string,
  frequency: PayFrequency,
  index: number,
): PayPeriod {
  const anchor = parseDate(payday)
  if (!anchor || !Number.isInteger(index)) {
    throw new Error('A valid payday and pay-period index are required.')
  }

  let endDate: Date
  let previousPayday: Date

  if (frequency === 'weekly' || frequency === 'biweekly') {
    const intervalDays = frequency === 'weekly' ? 7 : 14
    endDate = addDays(anchor, intervalDays * index)
    previousPayday = addDays(endDate, -intervalDays)
  } else if (frequency === 'monthly') {
    endDate = dateInMonth(anchor, index)
    previousPayday = dateInMonth(anchor, index - 1)
  } else {
    const anchorMonth = anchor.getUTCFullYear() * 12 + anchor.getUTCMonth()
    const anchorSlot = anchor.getUTCDate() === 15 ? 1 : 0
    const targetSlot = anchorMonth * 2 + anchorSlot + index
    endDate = semimonthlyPayday(targetSlot)
    previousPayday = semimonthlyPayday(targetSlot - 1)
  }

  return {
    payday: toISODate(endDate),
    startDate: toISODate(addDays(previousPayday, 1)),
    endDate: toISODate(endDate),
    frequency,
  }
}

function parseDate(value: string): Date | null {
  if (!DATE_PATTERN.test(value)) {
    return null
  }
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isNaN(date.getTime()) || toISODate(date) !== value ? null : date
}

function dateInMonth(anchor: Date, monthOffset: number): Date {
  const absoluteMonth = anchor.getUTCFullYear() * 12 + anchor.getUTCMonth() + monthOffset
  const year = Math.floor(absoluteMonth / 12)
  const month = absoluteMonth - year * 12
  const day = Math.min(anchor.getUTCDate(), new Date(Date.UTC(year, month + 1, 0)).getUTCDate())
  return new Date(Date.UTC(year, month, day))
}

function semimonthlyPayday(absoluteSlot: number): Date {
  const monthIndex = Math.floor(absoluteSlot / 2)
  const slot = absoluteSlot - monthIndex * 2
  const year = Math.floor(monthIndex / 12)
  const month = monthIndex - year * 12
  return new Date(Date.UTC(year, month, slot === 0 ? 1 : 15))
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_IN_MILLISECONDS)
}

function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10)
}
