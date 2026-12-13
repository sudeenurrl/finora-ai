import { describe, expect, it } from 'vitest'
import {
  calculateFinancialAccountSummary,
  formatFinancialBalanceInput,
  parseFinancialBalanceToCents,
  validateFinancialAccountName,
} from './financialAccounts'
import type { FinancialAccount } from '../types/financialAccount'

function financialAccount(
  type: FinancialAccount['type'],
  balanceCents: number,
  name: string = type,
): FinancialAccount {
  return {
    id: `${type}-${name}`,
    name,
    type,
    balanceCents,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  }
}

describe('personal financial account calculations', () => {
  it('returns zero totals for an empty account collection', () => {
    expect(calculateFinancialAccountSummary([])).toEqual({
      totalAssetsCents: 0,
      totalLiabilitiesCents: 0,
      netWorthCents: 0,
      accountCount: 0,
    })
  })

  it('counts credit-card debt as a liability and overpayments as an asset', () => {
    const accounts = [
      financialAccount('checking', 250_000),
      financialAccount('savings', 500_000),
      financialAccount('investment', 100_000),
      financialAccount('cash', -10_000, 'Cash overdraft'),
      financialAccount('credit-card', 75_000, 'Card debt'),
      financialAccount('credit-card', -5_000, 'Card overpayment'),
    ]

    expect(calculateFinancialAccountSummary(accounts)).toEqual({
      totalAssetsCents: 855_000,
      totalLiabilitiesCents: 85_000,
      netWorthCents: 770_000,
      accountCount: 6,
    })
  })

  it('treats a negative asset balance as a liability', () => {
    expect(calculateFinancialAccountSummary([
      financialAccount('checking', -12_345, 'Overdrawn checking'),
    ])).toMatchObject({
      totalAssetsCents: 0,
      totalLiabilitiesCents: 12_345,
      netWorthCents: -12_345,
    })
  })

  it('parses signed whole-cent balances and validates account names', () => {
    expect(parseFinancialBalanceToCents('-1,234.56')).toBe(-123_456)
    expect(parseFinancialBalanceToCents('0.07')).toBe(7)
    expect(formatFinancialBalanceInput(-123_456)).toBe('-1234.56')
    expect(validateFinancialAccountName('  Everyday Checking  ')).toBe('Everyday Checking')
    expect(() => parseFinancialBalanceToCents('-1.001')).toThrow()
    expect(() => validateFinancialAccountName('  ')).toThrow()
  })
})
