import { describe, expect, it } from 'vitest'
import {
  calculatePlansSummary,
  calculatePaycheckSummary,
  estimateAverageMonthlyIncomeCents,
  getCurrentPayPeriodIndex,
  getPayPeriodAtIndex,
  parseMoneyToCents,
  validateCategoryName,
  validatePayday,
} from './paycheckCalculations'
import type { BudgetAllocation, PayFrequency } from '../types/paycheck'

const allocations: BudgetAllocation[] = [
  { id: 'bills', category: 'bills', name: 'Bills & essentials', amountCents: 55_000 },
  { id: 'savings', category: 'savings', name: 'Savings', amountCents: 17_500 },
  { id: 'groceries', category: 'groceries', name: 'Groceries', amountCents: 10_000 },
]

describe('parseMoneyToCents', () => {
  it('converts whole and decimal amounts to exact integer cents', () => {
    expect(parseMoneyToCents('1250')).toBe(125_000)
    expect(parseMoneyToCents('1,000')).toBe(100_000)
    expect(parseMoneyToCents('1,000.00')).toBe(100_000)
    expect(parseMoneyToCents('1250.4')).toBe(125_040)
    expect(parseMoneyToCents('0.09')).toBe(9)
    expect(parseMoneyToCents('99999999.99')).toBe(9_999_999_999)
  })

  it.each([
    '',
    '   ',
    '-1.00',
    '1.009',
    'one hundred',
    '100,00.00',
    '1,00.00',
    '1000,000.00',
    '100000000.00',
  ])('rejects invalid monetary input %j without rounding', (value) => {
    expect(() => parseMoneyToCents(value)).toThrow()
  })

})

describe('paycheck summaries', () => {
  it('calculates allocation total, remaining income, planned savings, and savings percentage', () => {
    expect(calculatePaycheckSummary(100_000, allocations)).toEqual({
      totalIncomeCents: 100_000,
      totalAllocatedCents: 82_500,
      remainingCents: 17_500,
      plannedSavingsCents: 17_500,
      savingsPercentage: 17.5,
      isOverAllocated: false,
      overAllocatedCents: 0,
    })
  })

  it('detects an over-allocated plan and reports the exact excess', () => {
    const result = calculatePaycheckSummary(100_000, [
      ...allocations,
      { id: 'extra', category: 'other', name: 'Other expenses', amountCents: 20_001 },
    ])

    expect(result.totalAllocatedCents).toBe(102_501)
    expect(result.remainingCents).toBe(-2_501)
    expect(result.isOverAllocated).toBe(true)
    expect(result.overAllocatedCents).toBe(2_501)
  })

  it('does not count planned savings as an ordinary spending category', () => {
    const summary = calculatePaycheckSummary(100_000, allocations)
    const plannedSpendingCents = summary.totalAllocatedCents - summary.plannedSavingsCents

    expect(plannedSpendingCents).toBe(65_000)
    expect(summary.plannedSavingsCents).toBe(17_500)
  })

  it('scales weekly and monthly overviews as integer-cent projections', () => {
    const plan = {
      id: 'plan-1',
      takeHomeCents: 100_000,
      payday: '2026-12-03',
      frequency: 'weekly' as const,
      allocations,
    }

    expect(calculatePlansSummary([plan], 'weekly').totalIncomeCents).toBe(100_000)
    expect(calculatePlansSummary([plan], 'monthly').totalIncomeCents).toBe(433_333)
    expect(calculatePlansSummary([plan], 'monthly').plannedSavingsCents).toBe(75_833)
  })
})

describe('pay frequencies and estimated monthly income', () => {
  it.each([
    ['weekly', 10_000, 43_333],
    ['biweekly', 10_000, 21_667],
    ['semimonthly', 10_000, 20_000],
    ['monthly', 10_000, 10_000],
  ] as Array<[PayFrequency, number, number]>)(
    'estimates monthly income for %s pay',
    (frequency, paycheckCents, expectedCents) => {
      expect(estimateAverageMonthlyIncomeCents(paycheckCents, frequency)).toBe(expectedCents)
    },
  )

  it('validates semimonthly payday dates and calendar dates', () => {
    expect(validatePayday('2026-12-01', 'semimonthly')).toBe('2026-12-01')
    expect(validatePayday('2026-12-15', 'semimonthly')).toBe('2026-12-15')
    expect(() => validatePayday('2026-12-08', 'semimonthly')).toThrow(/1st or 15th/)
    expect(() => validatePayday('2026-02-30', 'weekly')).toThrow(/valid payday/)
  })

  it('validates custom category names and rejects duplicates', () => {
    expect(validateCategoryName('Pet care')).toBe('Pet care')
    expect(() => validateCategoryName('  ')).toThrow(/category name/)
    expect(() => validateCategoryName('Bills', ['bills'])).toThrow(/already exists/)
    expect(() => validateCategoryName('Food@home')).toThrow(/letters, numbers/)
  })
})

describe('pay period navigation', () => {
  it('steps through weekly pay periods', () => {
    expect(getPayPeriodAtIndex('2026-12-03', 'weekly', 1)).toEqual({
      payday: '2026-12-10',
      startDate: '2026-12-04',
      endDate: '2026-12-10',
      frequency: 'weekly',
    })
    expect(getCurrentPayPeriodIndex('2026-12-03', 'weekly', new Date('2026-12-03T00:00:00Z'))).toBe(0)
  })

  it('navigates biweekly pay periods in exact fourteen-day intervals', () => {
    expect(getPayPeriodAtIndex('2026-12-03', 'biweekly', -1)).toEqual({
      payday: '2026-11-19',
      startDate: '2026-11-06',
      endDate: '2026-11-19',
      frequency: 'biweekly',
    })
    expect(getCurrentPayPeriodIndex('2026-12-10', 'biweekly', new Date('2026-11-20T00:00:00Z'))).toBe(-1)
  })

  it('uses the 1st and 15th schedule for semimonthly plans', () => {
    expect(getPayPeriodAtIndex('2026-12-15', 'semimonthly', 1)).toEqual({
      payday: '2027-01-01',
      startDate: '2026-12-16',
      endDate: '2027-01-01',
      frequency: 'semimonthly',
    })
    expect(getCurrentPayPeriodIndex('2026-12-15', 'semimonthly', new Date('2026-12-03T00:00:00Z'))).toBe(0)
  })

  it('clamps monthly paydays to short months without losing the period boundary', () => {
    expect(getPayPeriodAtIndex('2026-01-31', 'monthly', 1)).toEqual({
      payday: '2026-02-28',
      startDate: '2026-02-01',
      endDate: '2026-02-28',
      frequency: 'monthly',
    })
    expect(getCurrentPayPeriodIndex('2026-01-31', 'monthly', new Date('2026-02-10T00:00:00Z'))).toBe(1)
  })
})
