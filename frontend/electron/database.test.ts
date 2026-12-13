import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openAccountDatabase } from './database.cjs'

const TEST_PASSWORD = 'fictional-test-password-2026'

describe('account database', () => {
  let directory: string
  let databasePath: string
  let store: ReturnType<typeof openAccountDatabase>

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'finora-account-database-'))
    databasePath = join(directory, 'finora.sqlite')
    store = openAccountDatabase(databasePath)
  })

  afterEach(() => {
    store.close()
    rmSync(directory, { recursive: true, force: true })
  })

  it('persists account credentials, profile, and paycheck plans after reopening', async () => {
    const account = await store.createAccount({
      email: 'Avery.Example@example.test',
      password: TEST_PASSWORD,
    })
    const profile = {
      firstName: 'Avery',
      priorities: ['emergency-fund', 'pay-off-debt'],
    }
    const plans = [{
      id: 'plan-one',
      takeHomeCents: 250_000,
      payday: '2026-06-01',
      frequency: 'biweekly',
      allocations: [
        {
          id: 'allocation-one',
          category: 'savings',
          name: 'Savings',
          amountCents: 50_000,
        },
      ],
    }]
    store.savePersonalData(account.id, profile, plans)
    store.close()
    store = openAccountDatabase(databasePath)

    expect(store.getAccountByEmail(' avery.example@EXAMPLE.test ')).toMatchObject({
      id: account.id,
      email: 'Avery.Example@example.test',
    })
    expect(store.getProfile(account.id)).toEqual(profile)
    expect(store.getPaycheckPlans(account.id)).toEqual(plans)
    await expect(store.verifyPassword(account.id, TEST_PASSWORD)).resolves.toBe(true)
    await expect(store.verifyPassword(account.id, 'incorrect password')).resolves.toBe(false)
  })

  it('migrates version-one databases without changing saved account or paycheck data', async () => {
    const account = await store.createAccount({
      email: 'migration@example.test',
      password: TEST_PASSWORD,
    })
    const profile = { firstName: 'Morgan', priorities: ['grow-savings'] }
    const plans = [{
      id: 'existing-plan',
      takeHomeCents: 320_000,
      payday: '2026-12-01',
      frequency: 'monthly',
      allocations: [],
    }]
    store.savePersonalData(account.id, profile, plans)
    store.close()

    const legacyDatabase = new DatabaseSync(databasePath)
    legacyDatabase.exec(`
      DROP TABLE personal_financial_accounts;
      PRAGMA user_version = 1;
    `)
    legacyDatabase.close()
    store = openAccountDatabase(databasePath)

    expect(store.getProfile(account.id)).toEqual(profile)
    expect(store.getPaycheckPlans(account.id)).toEqual(plans)
    expect(store.getFinancialAccounts(account.id)).toEqual([])
    const migratedDatabase = new DatabaseSync(databasePath)
    expect(migratedDatabase.prepare('PRAGMA user_version').get().user_version).toBe(2)
    migratedDatabase.close()
  })

  it('creates, edits, deletes, and restores personal financial accounts', async () => {
    const owner = await store.createAccount({
      email: 'financial-accounts@example.test',
      password: TEST_PASSWORD,
    })
    const inputAccounts = [
      { name: 'Everyday', type: 'checking', balanceCents: 125_500 },
      { name: 'Rainy Day', type: 'savings', balanceCents: 500_000 },
      { name: 'Wallet', type: 'cash', balanceCents: 2_500 },
      { name: 'Travel Card', type: 'credit-card', balanceCents: 45_000 },
      { name: 'Index Fund', type: 'investment', balanceCents: 980_000 },
    ]
    const created = inputAccounts.map((input) =>
      store.createFinancialAccount(owner.id, input),
    )
    expect(new Set(created.map(({ id }) => id)).size).toBe(inputAccounts.length)
    expect(created[0]).toMatchObject({
      ...inputAccounts[0],
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    })

    const updated = store.updateFinancialAccount(owner.id, created[0].id, {
      name: 'Everyday overdraft',
      type: 'checking',
      balanceCents: -12_345,
    })
    expect(updated).toMatchObject({
      id: created[0].id,
      name: 'Everyday overdraft',
      type: 'checking',
      balanceCents: -12_345,
      createdAt: created[0].createdAt,
    })
    expect(updated?.updatedAt).toBeTruthy()
    store.close()
    store = openAccountDatabase(databasePath)

    const expectedAccounts = [
      updated,
      ...created.slice(1),
    ].sort((first, second) =>
      first.createdAt.localeCompare(second.createdAt) || first.id.localeCompare(second.id),
    )
    expect(store.getFinancialAccounts(owner.id)).toEqual(expectedAccounts)
    expect(store.deleteFinancialAccount(owner.id, created[1].id)).toBe(true)
    expect(store.deleteFinancialAccount(owner.id, created[1].id)).toBe(false)
    expect(store.getFinancialAccounts(owner.id)).toHaveLength(4)
  })

  it('keeps financial accounts private to their owner', async () => {
    const first = await store.createAccount({
      email: 'first-financial@example.test',
      password: TEST_PASSWORD,
    })
    const second = await store.createAccount({
      email: 'second-financial@example.test',
      password: TEST_PASSWORD,
    })
    const financialAccount = store.createFinancialAccount(first.id, {
      name: 'Checking',
      type: 'checking',
      balanceCents: 25_000,
    })

    expect(store.getFinancialAccounts(second.id)).toEqual([])
    expect(store.updateFinancialAccount(second.id, financialAccount.id, {
      name: 'Stolen',
      type: 'cash',
      balanceCents: 1,
    })).toBeNull()
    expect(store.deleteFinancialAccount(second.id, financialAccount.id)).toBe(false)
    expect(store.getFinancialAccounts(first.id)).toEqual([financialAccount])
  })

  it('rejects invalid financial account names, types, and balances', async () => {
    const owner = await store.createAccount({
      email: 'invalid-financial@example.test',
      password: TEST_PASSWORD,
    })
    for (const invalidInput of [
      { name: '   ', type: 'checking', balanceCents: 100 },
      { name: 'A'.repeat(61), type: 'checking', balanceCents: 100 },
      { name: 'Account', type: 'crypto', balanceCents: 100 },
      { name: 'Account', type: 'checking', balanceCents: 1.5 },
      { name: 'Account', type: 'checking', balanceCents: 10_000_000_000 },
    ]) {
      expect(() => store.createFinancialAccount(owner.id, invalidInput)).toThrow()
    }
  })

  it('normalizes email addresses and rejects duplicate accounts', async () => {
    const account = await store.createAccount({
      email: ' Person@example.test ',
      password: TEST_PASSWORD,
    })

    await expect(store.createAccount({
      email: 'person@EXAMPLE.test',
      password: TEST_PASSWORD,
    })).rejects.toThrow(/already uses this email/)
    expect(store.getAccountByEmail('PERSON@example.test')?.id).toBe(account.id)
  })

  it('keeps password hashes private and stores no plaintext password', async () => {
    const account = await store.createAccount({
      email: 'secure@example.test',
      password: TEST_PASSWORD,
    })
    const rawDatabase = new DatabaseSync(databasePath)
    const stored = rawDatabase.prepare(`
      SELECT password_algorithm, password_salt, password_hash,
        scrypt_n, scrypt_r, scrypt_p, password_key_length
      FROM accounts WHERE id = ?
    `).get(account.id)
    rawDatabase.close()

    expect(account).not.toHaveProperty('password')
    expect(account).not.toHaveProperty('passwordHash')
    expect(stored.password_algorithm).toBe('scrypt')
    expect(stored.password_salt).not.toBe(TEST_PASSWORD)
    expect(stored.password_hash).not.toBe(TEST_PASSWORD)
    expect(stored).toMatchObject({
      scrypt_n: 32_768,
      scrypt_r: 8,
      scrypt_p: 1,
      password_key_length: 64,
    })
  })

  it('isolates profiles and paycheck plans by account', async () => {
    const first = await store.createAccount({
      email: 'first@example.test',
      password: TEST_PASSWORD,
    })
    const second = await store.createAccount({
      email: 'second@example.test',
      password: TEST_PASSWORD,
    })
    store.saveProfile(first.id, {
      firstName: 'First',
      priorities: ['grow-savings'],
    })
    store.savePaycheckPlans(first.id, [{
      id: 'first-plan',
      takeHomeCents: 100_000,
      payday: '2026-06-15',
      frequency: 'monthly',
      allocations: [],
    }])

    expect(store.getProfile(second.id)).toBeNull()
    expect(store.getPaycheckPlans(second.id)).toEqual([])
    expect(() => store.savePaycheckPlans('missing-account', [])).toThrow(/unknown account/)
  })

  it('rejects invalid emails, passwords, profiles, and paycheck values', async () => {
    await expect(store.createAccount({
      email: 'not-an-email',
      password: TEST_PASSWORD,
    })).rejects.toThrow(/valid email/)
    await expect(store.createAccount({
      email: 'short-password@example.test',
      password: 'short',
    })).rejects.toThrow(/at least 12 characters/)

    const account = await store.createAccount({
      email: 'valid@example.test',
      password: TEST_PASSWORD,
    })
    expect(() => store.saveProfile(account.id, {
      firstName: 'Avery',
      priorities: ['unknown-priority'],
    })).toThrow(/priorities are invalid/)
    expect(() => store.savePaycheckPlans(account.id, [{
      id: 'invalid-plan',
      takeHomeCents: 1.5,
      payday: '2026-06-01',
      frequency: 'weekly',
      allocations: [],
    }])).toThrow(/whole number of cents/)
    expect(() => store.savePaycheckPlans(account.id, [{
      id: 'invalid-date',
      takeHomeCents: 100_000,
      payday: '2026-02-30',
      frequency: 'weekly',
      allocations: [],
    }])).toThrow(/valid ISO date/)
  })

  it('rolls back replacement plans when an allocation insert fails', async () => {
    const account = await store.createAccount({
      email: 'transaction@example.test',
      password: TEST_PASSWORD,
    })
    const existingPlans = [{
      id: 'existing-plan',
      takeHomeCents: 100_000,
      payday: '2026-06-01',
      frequency: 'weekly',
      allocations: [],
    }]
    store.savePaycheckPlans(account.id, existingPlans)

    const rawDatabase = new DatabaseSync(databasePath)
    rawDatabase.exec(`
      CREATE TRIGGER reject_test_allocation
      BEFORE INSERT ON paycheck_allocations
      WHEN NEW.name = 'Trigger rollback'
      BEGIN
        SELECT RAISE(ABORT, 'forced allocation failure');
      END;
    `)
    rawDatabase.close()

    expect(() => store.savePaycheckPlans(account.id, [
      {
        id: 'new-plan',
        takeHomeCents: 200_000,
        payday: '2026-06-15',
        frequency: 'biweekly',
        allocations: [],
      },
      {
        id: 'trigger-plan',
        takeHomeCents: 150_000,
        payday: '2026-06-15',
        frequency: 'monthly',
        allocations: [{
          id: 'trigger-allocation',
          category: 'other',
          name: 'Trigger rollback',
          amountCents: 1_000,
        }],
      },
    ])).toThrow(/forced allocation failure/)
    expect(store.getPaycheckPlans(account.id)).toEqual(existingPlans)
  })

  it('creates database files with private permissions on POSIX systems', async () => {
    await store.createAccount({
      email: 'permissions@example.test',
      password: TEST_PASSWORD,
    })
    if (process.platform !== 'win32') {
      const { mode } = statSync(databasePath)
      expect(mode & 0o777).toBe(0o600)
    }
  })
})
