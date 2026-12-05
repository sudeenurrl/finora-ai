import { describe, expect, it } from 'vitest'
import { completeOnboarding, getAvatarInitials, validateFirstName } from './onboarding'
import type { PaycheckPlan } from '../types/paycheck'

const existingPlan: PaycheckPlan = {
  id: 'existing-plan',
  takeHomeCents: 125_000,
  payday: '2026-12-04',
  frequency: 'weekly',
  allocations: [],
}

const paycheckDraft: PaycheckPlan = {
  ...existingPlan,
  id: 'new-plan',
  takeHomeCents: 200_000,
}

describe('personal profile validation', () => {
  it('allows an omitted name and trims valid preferred names', () => {
    expect(validateFirstName('   ')).toBe('')
    expect(validateFirstName('  Ana-María  ')).toBe('Ana-María')
    expect(getAvatarInitials('Jamie Lee')).toBe('JL')
    expect(getAvatarInitials('Avery')).toBe('A')
    expect(getAvatarInitials('')).toBe('F')
  })

  it.each(['Name2', 'First  Name', 'x'.repeat(41), 'Name!'])(
    'rejects invalid preferred name %j',
    (name) => {
      expect(() => validateFirstName(name)).toThrow()
    },
  )
})

describe('onboarding completion', () => {
  it('completes with an optional paycheck and selected priorities', () => {
    expect(completeOnboarding({
      firstName: '  Riley ',
      priorities: ['emergency-fund', 'grow-savings'],
      existingPlans: [],
      paycheckDraft,
    })).toEqual({
      profile: {
        firstName: 'Riley',
        priorities: ['emergency-fund', 'grow-savings'],
      },
      paycheckPlans: [paycheckDraft],
    })

    expect(completeOnboarding({
      firstName: '',
      priorities: [],
      existingPlans: [],
    }).paycheckPlans).toEqual([])
  })

  it('preserves existing paycheck plans without adding or overwriting one', () => {
    const result = completeOnboarding({
      firstName: 'Riley',
      priorities: [],
      existingPlans: [existingPlan],
      paycheckDraft,
    })

    expect(result.paycheckPlans).toBeInstanceOf(Array)
    expect(result.paycheckPlans).toEqual([existingPlan])
    expect(result.paycheckPlans).not.toContain(paycheckDraft)
  })
})
