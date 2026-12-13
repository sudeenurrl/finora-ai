const { randomBytes, randomUUID } = require('node:crypto')
const { hashPassword, verifyPassword } = require('./passwords.cjs')

const CHANNELS = {
  register: 'finora:auth:register',
  login: 'finora:auth:login',
  getSession: 'finora:auth:get-session',
  logout: 'finora:auth:logout',
  savePersonalData: 'finora:personal:save',
  createFinancialAccount: 'finora:personal:accounts:create',
  updateFinancialAccount: 'finora:personal:accounts:update',
  deleteFinancialAccount: 'finora:personal:accounts:delete',
}
const LOGIN_WINDOW_MS = 15 * 60 * 1000
const MAX_LOGIN_ATTEMPTS = 5
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u

class PublicError extends Error {}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function validateKeys(value, expectedKeys, label) {
  if (!isRecord(value)) {
    throw new TypeError(`${label} must be an object.`)
  }
  const actualKeys = Object.keys(value).sort()
  const requiredKeys = [...expectedKeys].sort()
  if (
    actualKeys.length !== requiredKeys.length ||
    actualKeys.some((key, index) => key !== requiredKeys[index])
  ) {
    throw new TypeError(`${label} has an invalid shape.`)
  }
}

function validateEmail(email) {
  if (
    typeof email !== 'string' ||
    email.trim().length > 254 ||
    !EMAIL_PATTERN.test(email.trim())
  ) {
    throw new TypeError('Enter a valid email address of at most 254 characters.')
  }
  return email.trim()
}

function validatePassword(password) {
  if (
    typeof password !== 'string' ||
    password.length > 1024 ||
    Buffer.byteLength(password, 'utf8') > 4096
  ) {
    throw new TypeError('Password must be at most 1024 characters.')
  }
}

function validatePreferredName(name) {
  if (typeof name !== 'string') {
    throw new TypeError('Preferred name must be a string.')
  }
  const trimmedName = name.trim()
  if (
    trimmedName.length > 40 ||
    (trimmedName && !/^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u.test(trimmedName))
  ) {
    throw new TypeError('Use up to 40 letters, with spaces, apostrophes, or hyphens if needed.')
  }
  return trimmedName
}

function sanitizeError(error, fallback) {
  if (error instanceof PublicError || error instanceof TypeError) {
    return error.message
  }
  return fallback
}

function registerAuthIpc({
  ipcMain,
  database,
  isTrustedSender,
  now = Date.now,
}) {
  let session
  const loginAttempts = new Map()
  const dummyCredential = hashPassword(randomBytes(32).toString('hex'))

  function requireTrustedSender(event) {
    if (
      typeof isTrustedSender !== 'function' ||
      !isTrustedSender(event)
    ) {
      throw new PublicError('This request is not allowed.')
    }
  }

  function requireSession(sessionToken) {
    if (
      typeof sessionToken !== 'string' ||
      !session ||
      session.token !== sessionToken
    ) {
      throw new PublicError('Please sign in to access personal information.')
    }
    return session
  }

  function makeSessionResult(accountId, token) {
    const account = database.getAccountById(accountId)
    if (!account) {
      throw new Error('Authenticated account no longer exists.')
    }
    return {
      sessionToken: token,
      account: {
        email: account.email,
        createdAt: account.createdAt,
      },
      profile: database.getProfile(accountId) ?? { firstName: '', priorities: [] },
      plans: database.getPaycheckPlans(accountId),
      financialAccounts: database.getFinancialAccounts(accountId),
    }
  }

  function handle(channel, fallback, operation) {
    ipcMain.handle(channel, async (event, ...args) => {
      try {
        requireTrustedSender(event)
        return { ok: true, value: await operation(event, ...args) }
      } catch (error) {
        return { ok: false, error: sanitizeError(error, fallback) }
      }
    })
  }

  handle(CHANNELS.register, 'Unable to create your account. Please try again.', async (_event, input) => {
    validateKeys(input, ['email', 'preferredName', 'password'], 'Registration details')
    const email = validateEmail(input.email)
    const preferredName = validatePreferredName(input.preferredName)
    validatePassword(input.password)
    if (input.password.length < 12) {
      throw new TypeError('Password must be at least 12 characters.')
    }

    let account
    try {
      account = await database.createAccount({
        email,
        password: input.password,
        firstName: preferredName,
      })
    } catch (error) {
      if (error instanceof Error && error.message.includes('already uses this email')) {
        throw new PublicError('An account already uses this email address.')
      }
      throw error
    }
    session = { accountId: account.id, token: randomUUID() }
    loginAttempts.delete(email.toLowerCase())
    return makeSessionResult(session.accountId, session.token)
  })

  handle(CHANNELS.login, 'Email or password is incorrect.', async (_event, input) => {
    validateKeys(input, ['email', 'password'], 'Sign-in details')
    const email = validateEmail(input.email)
    validatePassword(input.password)
    const normalizedEmail = email.toLowerCase()
    const timestamp = now()
    const previous = loginAttempts.get(normalizedEmail)
    const attempts = previous && timestamp - previous.startedAt < LOGIN_WINDOW_MS
      ? previous
      : { startedAt: timestamp, count: 0 }

    if (attempts.count >= MAX_LOGIN_ATTEMPTS) {
      throw new PublicError('Too many sign-in attempts. Try again in 15 minutes.')
    }

    const account = database.getAccountByEmail(email)
    const validPassword = account
      ? await database.verifyPassword(account.id, input.password)
      : await verifyPassword(input.password, await dummyCredential)
    if (!account || !validPassword) {
      attempts.count += 1
      loginAttempts.set(normalizedEmail, attempts)
      throw new PublicError('Email or password is incorrect.')
    }

    loginAttempts.delete(normalizedEmail)
    session = { accountId: account.id, token: randomUUID() }
    return makeSessionResult(session.accountId, session.token)
  })

  handle(CHANNELS.getSession, 'Unable to load your account. Please try again.', (...args) => {
    if (args.length !== 1) {
      throw new TypeError('Session request has an invalid shape.')
    }
    return session ? makeSessionResult(session.accountId, session.token) : null
  })

  handle(CHANNELS.logout, 'Unable to log out. Please try again.', (_event, input) => {
    validateKeys(input, ['sessionToken'], 'Sign-out details')
    requireSession(input.sessionToken)
    session = undefined
  })

  handle(CHANNELS.savePersonalData, 'Could not save your changes. Please try again.', (_event, input) => {
    validateKeys(input, ['sessionToken', 'profile', 'plans'], 'Personal data')
    const activeSession = requireSession(input.sessionToken)
    database.savePersonalData(activeSession.accountId, input.profile, input.plans)
  })

  handle(
    CHANNELS.createFinancialAccount,
    'Could not create the account. Please try again.',
    (_event, input) => {
      validateKeys(input, ['sessionToken', 'account'], 'Account creation')
      const activeSession = requireSession(input.sessionToken)
      database.createFinancialAccount(activeSession.accountId, input.account)
      return database.getFinancialAccounts(activeSession.accountId)
    },
  )

  handle(
    CHANNELS.updateFinancialAccount,
    'Could not update the account. Please try again.',
    (_event, input) => {
      validateKeys(input, ['sessionToken', 'accountId', 'account'], 'Account update')
      const activeSession = requireSession(input.sessionToken)
      const updated = database.updateFinancialAccount(
        activeSession.accountId,
        input.accountId,
        input.account,
      )
      if (!updated) {
        throw new PublicError('That financial account could not be found.')
      }
      return database.getFinancialAccounts(activeSession.accountId)
    },
  )

  handle(
    CHANNELS.deleteFinancialAccount,
    'Could not delete the account. Please try again.',
    (_event, input) => {
      validateKeys(input, ['sessionToken', 'accountId'], 'Account deletion')
      const activeSession = requireSession(input.sessionToken)
      if (!database.deleteFinancialAccount(activeSession.accountId, input.accountId)) {
        throw new PublicError('That financial account could not be found.')
      }
      return database.getFinancialAccounts(activeSession.accountId)
    },
  )

  return () => {
    for (const channel of Object.values(CHANNELS)) {
      ipcMain.removeHandler(channel)
    }
    session = undefined
    loginAttempts.clear()
  }
}

module.exports = { CHANNELS, registerAuthIpc }
