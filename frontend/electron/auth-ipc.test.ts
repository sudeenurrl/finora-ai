import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CHANNELS, registerAuthIpc } from './auth-ipc.cjs'
import { openAccountDatabase } from './database.cjs'

const TEST_PASSWORD = 'local-test-password-2026'

interface IpcResponse {
  ok: boolean
  value?: {
    sessionToken: string
    account: { email: string; createdAt?: string }
    profile: { firstName: string; priorities: string[] }
    plans: unknown[]
    financialAccounts: Array<{
      id: string
      name: string
      type: string
      balanceCents: number
    }>
  } | null
  error?: string
}

describe('authenticated Electron IPC', () => {
  let directory: string
  let databasePath: string
  let database: ReturnType<typeof openAccountDatabase>
  let handlers: Map<string, (event: unknown, ...args: unknown[]) => Promise<unknown>>
  let unregister: () => void
  let trustedSender: object
  let trustedFrame: object

  const invoke = async (channel: string, ...args: unknown[]): Promise<IpcResponse> => {
    const handler = handlers.get(channel)
    if (!handler) throw new Error(`Missing IPC handler for ${channel}`)
    return handler(
      { sender: trustedSender, senderFrame: trustedFrame },
      ...args,
    ) as Promise<IpcResponse>
  }

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'finora-auth-ipc-'))
    databasePath = join(directory, 'finora.sqlite')
    database = openAccountDatabase(databasePath)
    handlers = new Map()
    trustedSender = {}
    trustedFrame = {}
    unregister = registerAuthIpc({
      ipcMain: {
        handle: (channel: string, listener: (event: unknown, ...args: unknown[]) => Promise<unknown>) => {
          handlers.set(channel, listener)
        },
        removeHandler: (channel: string) => handlers.delete(channel),
      },
      database,
      isTrustedSender: (event: unknown) => {
        if (!event || typeof event !== 'object') return false
        const senderEvent = event as { sender?: unknown; senderFrame?: unknown }
        return senderEvent.sender === trustedSender && senderEvent.senderFrame === trustedFrame
      },
    })
  })

  afterEach(() => {
    unregister()
    database.close()
    rmSync(directory, { recursive: true, force: true })
  })

  it('registers, logs in, and rejects duplicate normalized emails', async () => {
    const registration = await invoke(CHANNELS.register, {
      email: 'Avery.Example@example.test',
      preferredName: 'Avery',
      password: TEST_PASSWORD,
    })
    expect(registration).toMatchObject({
      ok: true,
      value: {
        account: { email: 'Avery.Example@example.test' },
        profile: { firstName: 'Avery', priorities: [] },
        plans: [],
      },
    })
    expect(registration.value).not.toHaveProperty('account.id')
    expect(registration.value).not.toHaveProperty('passwordHash')

    const duplicate = await invoke(CHANNELS.register, {
      email: ' avery.example@EXAMPLE.test ',
      preferredName: 'Avery',
      password: TEST_PASSWORD,
    })
    expect(duplicate).toMatchObject({
      ok: false,
      error: 'An account already uses this email address.',
    })

    const login = await invoke(CHANNELS.login, {
      email: 'AVERY.EXAMPLE@example.test',
      password: TEST_PASSWORD,
    })
    expect(login).toMatchObject({
      ok: true,
      value: {
        account: { email: 'Avery.Example@example.test' },
        profile: { firstName: 'Avery' },
      },
    })
  })

  it('validates registration and gives safe incorrect-password responses with throttling', async () => {
    const invalid = await invoke(CHANNELS.register, {
      email: 'not-an-email',
      preferredName: '',
      password: 'short',
    })
    expect(invalid).toMatchObject({ ok: false })
    expect(await invoke(CHANNELS.register, {
      email: 'valid@example.test',
      preferredName: '<unsafe>',
      password: TEST_PASSWORD,
    })).toMatchObject({ ok: false })

    await invoke(CHANNELS.register, {
      email: 'attempts@example.test',
      preferredName: '',
      password: TEST_PASSWORD,
    })
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(await invoke(CHANNELS.login, {
        email: 'attempts@example.test',
        password: 'incorrect-password',
      })).toMatchObject({ ok: false, error: 'Email or password is incorrect.' })
    }
    expect(await invoke(CHANNELS.login, {
      email: 'attempts@example.test',
      password: 'incorrect-password',
    })).toMatchObject({
      ok: false,
      error: 'Too many sign-in attempts. Try again in 15 minutes.',
    })
  })

  it('keeps account-free demo requests separate and isolates authenticated accounts', async () => {
    const unauthenticated = await invoke(CHANNELS.savePersonalData, {
      accountId: 'some-renderer-selected-account',
      sessionToken: 'renderer-supplied-token',
      profile: { firstName: 'Avery', priorities: [] },
      plans: [],
    })
    expect(unauthenticated).toMatchObject({ ok: false })

    const first = await invoke(CHANNELS.register, {
      email: 'first@example.test',
      preferredName: 'First',
      password: TEST_PASSWORD,
    })
    const firstToken = first.value!.sessionToken
    expect(await invoke(CHANNELS.savePersonalData, {
      accountId: 'second-account',
      sessionToken: firstToken,
      profile: { firstName: 'First', priorities: [] },
      plans: [],
    })).toMatchObject({ ok: false })
    const firstPlan = {
      id: 'first-plan',
      takeHomeCents: 150_000,
      payday: '2026-12-01',
      frequency: 'monthly',
      allocations: [{
        id: 'first-custom',
        category: 'custom',
        name: 'Books',
        amountCents: 12_345,
      }],
    }
    expect(await invoke(CHANNELS.savePersonalData, {
      sessionToken: firstToken,
      profile: { firstName: 'First', priorities: ['grow-savings'] },
      plans: [firstPlan],
    })).toMatchObject({ ok: true })

    const second = await invoke(CHANNELS.register, {
      email: 'second@example.test',
      preferredName: 'Second',
      password: TEST_PASSWORD,
    })
    expect(await invoke(CHANNELS.savePersonalData, {
      sessionToken: firstToken,
      profile: { firstName: 'Wrong account', priorities: [] },
      plans: [],
    })).toMatchObject({ ok: false })
    expect(await invoke(CHANNELS.getSession)).toMatchObject({
      ok: true,
      value: {
        account: { email: 'second@example.test' },
        profile: { firstName: 'Second', priorities: [] },
        plans: [],
      },
    })

    const deniedSender = await handlers.get(CHANNELS.savePersonalData)!(
      { sender: {}, senderFrame: trustedFrame },
      {
        sessionToken: second.value!.sessionToken,
        profile: { firstName: 'Second', priorities: [] },
        plans: [],
      },
    ) as { ok: boolean }
    expect(deniedSender.ok).toBe(false)

    expect(await invoke(CHANNELS.logout, { sessionToken: second.value!.sessionToken }))
      .toMatchObject({ ok: true })
    expect(await invoke(CHANNELS.getSession)).toMatchObject({ ok: true, value: null })
    const firstAccountId = database.getAccountByEmail('first@example.test')?.id
    expect(firstAccountId).toBeDefined()
    expect(database.getProfile(firstAccountId!)).toEqual({
      firstName: 'First',
      priorities: ['grow-savings'],
    })
    expect(database.getPaycheckPlans(firstAccountId!)).toEqual([firstPlan])
  })

  it('authorizes financial-account operations from the active session and isolates account switches', async () => {
    const unauthenticated = await invoke(CHANNELS.createFinancialAccount, {
      sessionToken: 'no-session',
      account: { name: 'Checking', type: 'checking', balanceCents: 25_000 },
    })
    expect(unauthenticated).toMatchObject({ ok: false })
    expect(await invoke(CHANNELS.updateFinancialAccount, {
      sessionToken: 'no-session',
      accountId: 'fictional-account-id',
      account: { name: 'Checking', type: 'checking', balanceCents: 25_000 },
    })).toMatchObject({ ok: false })
    expect(await invoke(CHANNELS.deleteFinancialAccount, {
      sessionToken: 'no-session',
      accountId: 'fictional-account-id',
    })).toMatchObject({ ok: false })
    expect(await invoke(CHANNELS.createFinancialAccount, {
      sessionToken: 'no-session',
      accountId: 'renderer-selected-owner',
      account: { name: 'Checking', type: 'checking', balanceCents: 25_000 },
    })).toMatchObject({ ok: false })

    const first = await invoke(CHANNELS.register, {
      email: 'accounts-first@example.test',
      preferredName: 'First',
      password: TEST_PASSWORD,
    })
    const firstToken = first.value!.sessionToken
    const firstAccounts = await invoke(CHANNELS.createFinancialAccount, {
      sessionToken: firstToken,
      account: { name: 'First checking', type: 'checking', balanceCents: 125_500 },
    })
    expect(firstAccounts).toMatchObject({
      ok: true,
      value: [{
        name: 'First checking',
        type: 'checking',
        balanceCents: 125_500,
      }],
    })
    const firstAccountId = firstAccounts.value![0].id

    const second = await invoke(CHANNELS.register, {
      email: 'accounts-second@example.test',
      preferredName: 'Second',
      password: TEST_PASSWORD,
    })
    const secondToken = second.value!.sessionToken
    expect(await invoke(CHANNELS.getSession)).toMatchObject({
      ok: true,
      value: { financialAccounts: [] },
    })
    expect(await invoke(CHANNELS.updateFinancialAccount, {
      sessionToken: secondToken,
      accountId: firstAccountId,
      account: { name: 'Changed', type: 'cash', balanceCents: 1 },
    })).toMatchObject({ ok: false })
    expect(await invoke(CHANNELS.deleteFinancialAccount, {
      sessionToken: secondToken,
      accountId: firstAccountId,
    })).toMatchObject({ ok: false })
    expect(await invoke(CHANNELS.updateFinancialAccount, {
      sessionToken: firstToken,
      accountId: firstAccountId,
      account: { name: 'Changed', type: 'cash', balanceCents: 1 },
    })).toMatchObject({ ok: false })

    await invoke(CHANNELS.logout, { sessionToken: secondToken })
    const firstLogin = await invoke(CHANNELS.login, {
      email: 'accounts-first@example.test',
      password: TEST_PASSWORD,
    })
    expect(firstLogin).toMatchObject({
      ok: true,
      value: {
        financialAccounts: [{
          id: firstAccountId,
          name: 'First checking',
          balanceCents: 125_500,
        }],
      },
    })
    expect(await invoke(CHANNELS.createFinancialAccount, {
      sessionToken: secondToken,
      account: { name: 'Stale session', type: 'cash', balanceCents: 1 },
    })).toMatchObject({ ok: false })
  })

  it('reports failed database writes without replacing previously saved data', async () => {
    const session = await invoke(CHANNELS.register, {
      email: 'write-failure@example.test',
      preferredName: 'Avery',
      password: TEST_PASSWORD,
    })
    const original = {
      id: 'saved-plan',
      takeHomeCents: 100_000,
      payday: '2026-12-01',
      frequency: 'monthly',
      allocations: [],
    }
    await invoke(CHANNELS.savePersonalData, {
      sessionToken: session.value!.sessionToken,
      profile: { firstName: 'Avery', priorities: ['emergency-fund'] },
      plans: [original],
    })

    const rawDatabase = new DatabaseSync(databasePath)
    rawDatabase.exec(`
      CREATE TRIGGER reject_test_allocation
      BEFORE INSERT ON paycheck_allocations
      BEGIN
        SELECT RAISE(ABORT, 'forced write failure');
      END;
    `)
    rawDatabase.close()

    const failed = await invoke(CHANNELS.savePersonalData, {
      sessionToken: session.value!.sessionToken,
      profile: { firstName: 'Changed', priorities: [] },
      plans: [{
        ...original,
        id: 'failed-plan',
        allocations: [{
          id: 'failed-allocation',
          category: 'other',
          name: 'Books',
          amountCents: 100,
        }],
      }],
    })
    expect(failed).toMatchObject({
      ok: false,
      error: 'Could not save your changes. Please try again.',
    })
    const accountId = database.getAccountByEmail('write-failure@example.test')?.id
    expect(accountId).toBeDefined()
    expect(database.getProfile(accountId!)).toEqual({
      firstName: 'Avery',
      priorities: ['emergency-fund'],
    })
    expect(database.getPaycheckPlans(accountId!)).toEqual([original])
  })
})
