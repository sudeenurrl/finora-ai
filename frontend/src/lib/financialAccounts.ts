import { parseMoneyToCents } from './paycheckCalculations'
import type {
  FinancialAccount,
  FinancialAccountType,
} from '../types/financialAccount'

const ACCOUNT_NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} &'’().-]{0,59}$/u

export interface FinancialAccountSummary {
  totalAssetsCents: number
  totalLiabilitiesCents: number
  netWorthCents: number
  accountCount: number
}

export function validateFinancialAccountName(input: string): string {
  const name = input.trim()
  if (!ACCOUNT_NAME_PATTERN.test(name)) {
    throw new Error('Use a name of 1 to 60 letters, numbers, spaces, or basic punctuation.')
  }
  return name
}

export function parseFinancialBalanceToCents(input: string): number {
  const value = input.trim()
  if (!value.startsWith('-')) return parseMoneyToCents(value)
  return -parseMoneyToCents(value.slice(1))
}

export function formatFinancialBalanceInput(balanceCents: number): string {
  const absoluteValue = Math.abs(balanceCents)
  const dollars = Math.floor(absoluteValue / 100)
  const cents = absoluteValue % 100
  const value = `${dollars}.${String(cents).padStart(2, '0')}`
  return balanceCents < 0 ? `-${value}` : value
}

export function getFinancialAccountTypeLabel(type: FinancialAccountType): string {
  return {
    checking: 'Checking',
    savings: 'Savings',
    cash: 'Cash',
    'credit-card': 'Credit card',
    investment: 'Investment',
  }[type]
}

export function calculateFinancialAccountSummary(
  accounts: FinancialAccount[],
): FinancialAccountSummary {
  let totalAssetsCents = 0
  let totalLiabilitiesCents = 0

  for (const account of accounts) {
    if (account.type === 'credit-card') {
      if (account.balanceCents >= 0) {
        totalLiabilitiesCents += account.balanceCents
      } else {
        totalAssetsCents -= account.balanceCents
      }
    } else if (account.balanceCents >= 0) {
      totalAssetsCents += account.balanceCents
    } else {
      totalLiabilitiesCents -= account.balanceCents
    }

    if (
      !Number.isSafeInteger(totalAssetsCents) ||
      !Number.isSafeInteger(totalLiabilitiesCents)
    ) {
      throw new RangeError('Combined account balances exceed the supported total.')
    }
  }

  const netWorthCents = totalAssetsCents - totalLiabilitiesCents
  if (!Number.isSafeInteger(netWorthCents)) {
    throw new RangeError('Combined account balances exceed the supported total.')
  }

  return {
    totalAssetsCents,
    totalLiabilitiesCents,
    netWorthCents,
    accountCount: accounts.length,
  }
}
