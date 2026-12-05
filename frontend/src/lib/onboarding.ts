import { FINANCIAL_PRIORITIES, type FinancialPriority, type PersonalProfile } from '../types/profile'
import type { PaycheckPlan } from '../types/paycheck'

export interface OnboardingCompletionInput {
  firstName: string
  priorities: FinancialPriority[]
  existingPlans: PaycheckPlan[]
  paycheckDraft?: PaycheckPlan
}

export interface OnboardingCompletion {
  profile: PersonalProfile
  paycheckPlans: PaycheckPlan[]
}

const FIRST_NAME_PATTERN = /^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u
const VALID_PRIORITIES = new Set<string>(FINANCIAL_PRIORITIES)

export function validateFirstName(input: string): string {
  const firstName = input.trim()
  if (!firstName) return ''
  if (firstName.length > 40 || !FIRST_NAME_PATTERN.test(firstName)) {
    throw new Error('Use up to 40 letters, with spaces, apostrophes, or hyphens if needed.')
  }
  return firstName
}

export function getAvatarInitials(firstName: string): string {
  const parts = firstName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'F'
  if (parts.length > 1) {
    return `${Array.from(parts[0])[0]}${Array.from(parts.at(-1) ?? '')[0]}`.toLocaleUpperCase()
  }
  return (Array.from(parts[0])[0] ?? 'F').toLocaleUpperCase()
}

export function completeOnboarding({
  firstName,
  priorities,
  existingPlans,
  paycheckDraft,
}: OnboardingCompletionInput): OnboardingCompletion {
  const normalizedName = validateFirstName(firstName)
  if (priorities.some((priority) => !VALID_PRIORITIES.has(priority))) {
    throw new Error('Choose valid financial priorities.')
  }

  return {
    profile: {
      firstName: normalizedName,
      priorities: [...new Set(priorities)],
    },
    paycheckPlans: existingPlans.length > 0
      ? existingPlans
      : paycheckDraft ? [paycheckDraft] : [],
  }
}
