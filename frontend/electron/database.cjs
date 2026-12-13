const { chmodSync, mkdirSync } = require('node:fs')
const path = require('node:path')
const { DatabaseSync } = require('node:sqlite')
const { randomUUID } = require('node:crypto')
const { hashPassword, verifyPassword } = require('./passwords.cjs')

const DATABASE_VERSION = 2
const MAX_AMOUNT_CENTS = 9_999_999_999
const MAX_ALLOCATIONS = 25
const MAX_FINANCIAL_ACCOUNT_BALANCE_CENTS = 9_999_999_999
const MAX_FINANCIAL_ACCOUNT_NAME_LENGTH = 60
const VALID_PRIORITIES = new Set([
  'emergency-fund',
  'pay-off-debt',
  'save-for-purchase',
  'control-spending',
  'grow-savings',
])
const VALID_FREQUENCIES = new Set(['weekly', 'biweekly', 'semimonthly', 'monthly'])
const VALID_CATEGORIES = new Set([
  'bills',
  'groceries',
  'transportation',
  'personal',
  'savings',
  'debt',
  'other',
  'custom',
])
const FIRST_NAME_PATTERN = /^[\p{L}\p{M}]+(?:[ '’-][\p{L}\p{M}]+)*$/u
const CATEGORY_NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} &'’-]{0,29}$/u
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u
const FINANCIAL_ACCOUNT_NAME_PATTERN =
  /^[\p{L}\p{N}][\p{L}\p{N} &'’().-]{0,59}$/u
const FINANCIAL_ACCOUNT_TYPES = new Set([
  'checking',
  'savings',
  'cash',
  'credit-card',
  'investment',
])

function withTransaction(database, operation) {
  database.exec('BEGIN IMMEDIATE')
  try {
    const result = operation()
    database.exec('COMMIT')
    return result
  } catch (error) {
    try {
      database.exec('ROLLBACK')
    } catch (rollbackError) {
      throw new AggregateError(
        [error, rollbackError],
        'Database operation and transaction rollback both failed.',
      )
    }
    throw error
  }
}

function migrate(database) {
  let { user_version: version } = database.prepare('PRAGMA user_version').get()
  if (version > DATABASE_VERSION) {
    throw new Error(`Database version ${version} is newer than supported version ${DATABASE_VERSION}.`)
  }
  if (version === DATABASE_VERSION) {
    return
  }

  if (version === 0) {
    withTransaction(database, () => {
      database.exec(`
      CREATE TABLE accounts (
        id TEXT PRIMARY KEY NOT NULL,
        email TEXT NOT NULL,
        normalized_email TEXT NOT NULL UNIQUE,
        password_algorithm TEXT NOT NULL CHECK (password_algorithm = 'scrypt'),
        password_salt TEXT NOT NULL CHECK (length(password_salt) = 32),
        password_hash TEXT NOT NULL CHECK (length(password_hash) = 128),
        scrypt_n INTEGER NOT NULL CHECK (scrypt_n = 32768),
        scrypt_r INTEGER NOT NULL CHECK (scrypt_r = 8),
        scrypt_p INTEGER NOT NULL CHECK (scrypt_p = 1),
        password_key_length INTEGER NOT NULL CHECK (password_key_length = 64),
        created_at TEXT NOT NULL
      );

      CREATE TABLE user_profiles (
        account_id TEXT PRIMARY KEY NOT NULL,
        first_name TEXT NOT NULL CHECK (length(first_name) <= 40),
        FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
      );

      CREATE TABLE financial_priorities (
        account_id TEXT NOT NULL,
        priority TEXT NOT NULL CHECK (
          priority IN (
            'emergency-fund',
            'pay-off-debt',
            'save-for-purchase',
            'control-spending',
            'grow-savings'
          )
        ),
        position INTEGER NOT NULL CHECK (position >= 0),
        PRIMARY KEY (account_id, priority),
        UNIQUE (account_id, position),
        FOREIGN KEY (account_id) REFERENCES user_profiles(account_id) ON DELETE CASCADE
      );

      CREATE TABLE paycheck_plans (
        account_id TEXT NOT NULL,
        id TEXT NOT NULL,
        take_home_cents INTEGER NOT NULL CHECK (
          typeof(take_home_cents) = 'integer'
          AND take_home_cents BETWEEN 1 AND ${MAX_AMOUNT_CENTS}
        ),
        payday TEXT NOT NULL CHECK (length(payday) = 10),
        frequency TEXT NOT NULL CHECK (
          frequency IN ('weekly', 'biweekly', 'semimonthly', 'monthly')
        ),
        PRIMARY KEY (account_id, id),
        FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
      );

      CREATE TABLE paycheck_allocations (
        account_id TEXT NOT NULL,
        plan_id TEXT NOT NULL,
        id TEXT NOT NULL,
        position INTEGER NOT NULL CHECK (position >= 0),
        category TEXT NOT NULL CHECK (
          category IN (
            'bills',
            'groceries',
            'transportation',
            'personal',
            'savings',
            'debt',
            'other',
            'custom'
          )
        ),
        name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 30),
        amount_cents INTEGER NOT NULL CHECK (
          typeof(amount_cents) = 'integer'
          AND amount_cents BETWEEN 0 AND ${MAX_AMOUNT_CENTS}
        ),
        PRIMARY KEY (account_id, plan_id, id),
        UNIQUE (account_id, plan_id, position),
        FOREIGN KEY (account_id, plan_id)
          REFERENCES paycheck_plans(account_id, id) ON DELETE CASCADE
      );

        PRAGMA user_version = 1;
      `)
    })
    version = 1
  }

  if (version === 1) {
    withTransaction(database, () => {
      database.exec(`
        CREATE TABLE personal_financial_accounts (
          id TEXT PRIMARY KEY NOT NULL,
          account_id TEXT NOT NULL,
          name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND ${MAX_FINANCIAL_ACCOUNT_NAME_LENGTH}),
          account_type TEXT NOT NULL CHECK (
            account_type IN ('checking', 'savings', 'cash', 'credit-card', 'investment')
          ),
          balance_cents INTEGER NOT NULL CHECK (
            typeof(balance_cents) = 'integer'
            AND balance_cents BETWEEN -${MAX_FINANCIAL_ACCOUNT_BALANCE_CENTS}
              AND ${MAX_FINANCIAL_ACCOUNT_BALANCE_CENTS}
          ),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
        );

        CREATE INDEX personal_financial_accounts_owner_idx
          ON personal_financial_accounts(account_id, created_at, id);

        PRAGMA user_version = 2;
      `)
    })
  }
}

function validateIdentifier(value, label) {
  if (
    typeof value !== 'string' ||
    value.length < 1 ||
    value.length > 128 ||
    Array.from(value).some((character) => {
      const codePoint = character.codePointAt(0)
      return codePoint <= 0x1f || (codePoint >= 0x7f && codePoint <= 0x9f)
    }) ||
    value.trim() !== value
  ) {
    throw new TypeError(`${label} must be a non-empty identifier of at most 128 characters.`)
  }
  return value
}

function validateObjectKeys(value, expectedKeys, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object.`)
  }
  const actualKeys = Object.keys(value).sort()
  const allowedKeys = [...expectedKeys].sort()
  if (
    actualKeys.length !== allowedKeys.length ||
    actualKeys.some((key, index) => key !== allowedKeys[index])
  ) {
    throw new TypeError(`${label} has an invalid shape.`)
  }
}

function validateFinancialAccountInput(input) {
  validateObjectKeys(input, ['name', 'type', 'balanceCents'], 'Financial account')
  if (typeof input.name !== 'string') {
    throw new TypeError('Account name must be a string.')
  }
  const name = input.name.trim()
  if (
    name.length > MAX_FINANCIAL_ACCOUNT_NAME_LENGTH ||
    !FINANCIAL_ACCOUNT_NAME_PATTERN.test(name)
  ) {
    throw new TypeError('Use a name of 1 to 60 letters, numbers, spaces, or basic punctuation.')
  }
  if (typeof input.type !== 'string' || !FINANCIAL_ACCOUNT_TYPES.has(input.type)) {
    throw new TypeError('Choose a supported financial account type.')
  }
  if (
    !Number.isSafeInteger(input.balanceCents) ||
    Math.abs(input.balanceCents) > MAX_FINANCIAL_ACCOUNT_BALANCE_CENTS
  ) {
    throw new TypeError('Account balance must be a whole-cent amount within the supported limit.')
  }
  return {
    name,
    type: input.type,
    balanceCents: input.balanceCents,
  }
}

function toFinancialAccount(row) {
  return {
    id: row.id,
    name: row.name,
    type: row.account_type,
    balanceCents: row.balance_cents,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function normalizeEmail(email) {
  if (typeof email !== 'string') {
    throw new TypeError('Email address must be a string.')
  }
  const trimmedEmail = email.trim()
  if (
    trimmedEmail.length > 254 ||
    !EMAIL_PATTERN.test(trimmedEmail)
  ) {
    throw new TypeError('Enter a valid email address of at most 254 characters.')
  }
  return { email: trimmedEmail, normalizedEmail: trimmedEmail.toLowerCase() }
}

function validateProfile(profile) {
  validateObjectKeys(profile, ['firstName', 'priorities'], 'Profile')
  if (typeof profile.firstName !== 'string') {
    throw new TypeError('Profile first name must be a string.')
  }
  const firstName = profile.firstName.trim()
  if (firstName.length > 40 || (firstName && !FIRST_NAME_PATTERN.test(firstName))) {
    throw new TypeError('Profile first name is invalid.')
  }
  if (
    !Array.isArray(profile.priorities) ||
    profile.priorities.some((priority) => !VALID_PRIORITIES.has(priority)) ||
    new Set(profile.priorities).size !== profile.priorities.length
  ) {
    throw new TypeError('Profile priorities are invalid.')
  }
  return { firstName, priorities: [...profile.priorities] }
}

function replaceProfile(database, accountId, profile) {
  database.prepare(`
    INSERT INTO user_profiles (account_id, first_name) VALUES (?, ?)
    ON CONFLICT(account_id) DO UPDATE SET first_name = excluded.first_name
  `).run(accountId, profile.firstName)
  database.prepare('DELETE FROM financial_priorities WHERE account_id = ?').run(accountId)
  const insertPriority = database.prepare(`
    INSERT INTO financial_priorities (account_id, priority, position) VALUES (?, ?, ?)
  `)
  profile.priorities.forEach((priority, position) => {
    insertPriority.run(accountId, priority, position)
  })
}

function replacePaycheckPlans(database, accountId, plans) {
  const account = database.prepare('SELECT 1 FROM accounts WHERE id = ?').get(accountId)
  if (!account) {
    throw new Error('Cannot save paycheck plans for an unknown account.')
  }
  database.prepare('DELETE FROM paycheck_plans WHERE account_id = ?').run(accountId)
  const insertPlan = database.prepare(`
    INSERT INTO paycheck_plans (account_id, id, take_home_cents, payday, frequency)
    VALUES (?, ?, ?, ?, ?)
  `)
  const insertAllocation = database.prepare(`
    INSERT INTO paycheck_allocations (
      account_id, plan_id, id, position, category, name, amount_cents
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `)
  for (const plan of plans) {
    insertPlan.run(accountId, plan.id, plan.takeHomeCents, plan.payday, plan.frequency)
    plan.allocations.forEach((allocation, position) => {
      insertAllocation.run(
        accountId,
        plan.id,
        allocation.id,
        position,
        allocation.category,
        allocation.name,
        allocation.amountCents,
      )
    })
  }
}

function validatePayday(payday, frequency) {
  if (typeof payday !== 'string' || !DATE_PATTERN.test(payday)) {
    throw new TypeError('Payday must be a valid ISO date.')
  }
  const date = new Date(`${payday}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== payday) {
    throw new TypeError('Payday must be a valid ISO date.')
  }
  if (frequency === 'semimonthly' && date.getUTCDate() !== 1 && date.getUTCDate() !== 15) {
    throw new TypeError('Semimonthly paydays must be the 1st or 15th.')
  }
}

function validatePlans(plans) {
  if (!Array.isArray(plans)) {
    throw new TypeError('Paycheck plans must be an array.')
  }
  const planIds = new Set()
  return plans.map((plan) => {
    validateObjectKeys(
      plan,
      ['id', 'takeHomeCents', 'payday', 'frequency', 'allocations'],
      'Paycheck plan',
    )
    const id = validateIdentifier(plan.id, 'Paycheck plan ID')
    if (planIds.has(id)) {
      throw new TypeError('Paycheck plan IDs must be unique.')
    }
    planIds.add(id)

    if (
      !Number.isSafeInteger(plan.takeHomeCents) ||
      plan.takeHomeCents < 1 ||
      plan.takeHomeCents > MAX_AMOUNT_CENTS
    ) {
      throw new TypeError('Take-home pay must be a positive whole number of cents within the supported limit.')
    }
    if (typeof plan.frequency !== 'string' || !VALID_FREQUENCIES.has(plan.frequency)) {
      throw new TypeError('Pay frequency is invalid.')
    }
    validatePayday(plan.payday, plan.frequency)
    if (!Array.isArray(plan.allocations) || plan.allocations.length > MAX_ALLOCATIONS) {
      throw new TypeError(`A paycheck plan must have at most ${MAX_ALLOCATIONS} allocations.`)
    }

    const allocationIds = new Set()
    const allocationNames = new Set()
    const allocations = plan.allocations.map((allocation) => {
      validateObjectKeys(
        allocation,
        ['id', 'category', 'name', 'amountCents'],
        'Paycheck allocation',
      )
      const allocationId = validateIdentifier(allocation.id, 'Allocation ID')
      if (allocationIds.has(allocationId)) {
        throw new TypeError('Allocation IDs must be unique within a paycheck plan.')
      }
      allocationIds.add(allocationId)
      if (typeof allocation.category !== 'string' || !VALID_CATEGORIES.has(allocation.category)) {
        throw new TypeError('Allocation category is invalid.')
      }
      if (typeof allocation.name !== 'string' || !CATEGORY_NAME_PATTERN.test(allocation.name)) {
        throw new TypeError('Allocation name must contain 1 to 30 valid characters.')
      }
      const normalizedName = allocation.name.toLowerCase()
      if (allocationNames.has(normalizedName)) {
        throw new TypeError('Allocation names must be unique within a paycheck plan.')
      }
      allocationNames.add(normalizedName)
      if (
        !Number.isSafeInteger(allocation.amountCents) ||
        allocation.amountCents < 0 ||
        allocation.amountCents > MAX_AMOUNT_CENTS
      ) {
        throw new TypeError('Allocation amounts must be whole cents within the supported limit.')
      }
      return {
        id: allocationId,
        category: allocation.category,
        name: allocation.name,
        amountCents: allocation.amountCents,
      }
    })

    return {
      id,
      takeHomeCents: plan.takeHomeCents,
      payday: plan.payday,
      frequency: plan.frequency,
      allocations,
    }
  })
}

function toPublicAccount(row) {
  if (!row) {
    return null
  }
  return {
    id: row.id,
    email: row.email,
    createdAt: row.created_at,
  }
}

class AccountDatabase {
  #database

  constructor(database) {
    this.#database = database
  }

  async createAccount({ email, password, firstName } = {}) {
    const { email: trimmedEmail, normalizedEmail } = normalizeEmail(email)
    if (typeof password !== 'string') {
      throw new TypeError('Password must be a string.')
    }
    if (firstName !== undefined && typeof firstName !== 'string') {
      throw new TypeError('Profile first name must be a string.')
    }
    const trimmedFirstName = firstName?.trim() ?? ''
    if (
      trimmedFirstName.length > 40 ||
      (trimmedFirstName && !FIRST_NAME_PATTERN.test(trimmedFirstName))
    ) {
      throw new TypeError('Profile first name is invalid.')
    }
    const existing = this.#database
      .prepare('SELECT 1 FROM accounts WHERE normalized_email = ?')
      .get(normalizedEmail)
    if (existing) {
      throw new Error('An account already uses this email address.')
    }

    const credential = await hashPassword(password)
    const account = {
      id: randomUUID(),
      email: trimmedEmail,
      normalizedEmail,
      createdAt: new Date().toISOString(),
    }
    withTransaction(this.#database, () => {
      this.#database.prepare(`
        INSERT INTO accounts (
          id, email, normalized_email, password_algorithm, password_salt,
          password_hash, scrypt_n, scrypt_r, scrypt_p, password_key_length, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        account.id,
        account.email,
        account.normalizedEmail,
        credential.parameters.algorithm,
        credential.salt,
        credential.hash,
        credential.parameters.n,
        credential.parameters.r,
        credential.parameters.p,
        credential.parameters.keyLength,
        account.createdAt,
      )
      if (firstName !== undefined) {
        this.#database.prepare(`
          INSERT INTO user_profiles (account_id, first_name) VALUES (?, ?)
        `).run(account.id, trimmedFirstName)
      }
    })
    return {
      id: account.id,
      email: account.email,
      createdAt: account.createdAt,
    }
  }

  getAccountById(accountId) {
    const id = validateIdentifier(accountId, 'Account ID')
    return toPublicAccount(
      this.#database.prepare(`
        SELECT id, email, created_at FROM accounts WHERE id = ?
      `).get(id),
    )
  }

  getAccountByEmail(email) {
    const { normalizedEmail } = normalizeEmail(email)
    return toPublicAccount(
      this.#database.prepare(`
        SELECT id, email, created_at FROM accounts WHERE normalized_email = ?
      `).get(normalizedEmail),
    )
  }

  async verifyPassword(accountId, password) {
    const id = validateIdentifier(accountId, 'Account ID')
    const account = this.#database.prepare(`
      SELECT password_algorithm, password_salt, password_hash,
        scrypt_n, scrypt_r, scrypt_p, password_key_length
      FROM accounts WHERE id = ?
    `).get(id)
    if (!account) {
      return false
    }
    return verifyPassword(password, {
      algorithm: account.password_algorithm,
      salt: account.password_salt,
      hash: account.password_hash,
      n: account.scrypt_n,
      r: account.scrypt_r,
      p: account.scrypt_p,
      keyLength: account.password_key_length,
    })
  }

  saveProfile(accountId, profile) {
    const id = validateIdentifier(accountId, 'Account ID')
    const validatedProfile = validateProfile(profile)
    return withTransaction(this.#database, () => {
      replaceProfile(this.#database, id, validatedProfile)
      return validatedProfile
    })
  }

  getProfile(accountId) {
    const id = validateIdentifier(accountId, 'Account ID')
    const profile = this.#database.prepare(`
      SELECT first_name FROM user_profiles WHERE account_id = ?
    `).get(id)
    if (!profile) {
      return null
    }
    const priorities = this.#database.prepare(`
      SELECT priority FROM financial_priorities
      WHERE account_id = ? ORDER BY position
    `).all(id)
    return {
      firstName: profile.first_name,
      priorities: priorities.map(({ priority }) => priority),
    }
  }

  savePaycheckPlans(accountId, plans) {
    const id = validateIdentifier(accountId, 'Account ID')
    const validatedPlans = validatePlans(plans)
    return withTransaction(this.#database, () => {
      replacePaycheckPlans(this.#database, id, validatedPlans)
      return validatedPlans
    })
  }

  savePersonalData(accountId, profile, plans) {
    const id = validateIdentifier(accountId, 'Account ID')
    const validatedProfile = validateProfile(profile)
    const validatedPlans = validatePlans(plans)
    return withTransaction(this.#database, () => {
      replaceProfile(this.#database, id, validatedProfile)
      replacePaycheckPlans(this.#database, id, validatedPlans)
      return { profile: validatedProfile, plans: validatedPlans }
    })
  }

  getPaycheckPlans(accountId) {
    const id = validateIdentifier(accountId, 'Account ID')
    const plans = this.#database.prepare(`
      SELECT id, take_home_cents, payday, frequency
      FROM paycheck_plans WHERE account_id = ? ORDER BY rowid
    `).all(id)
    if (plans.length === 0) {
      return []
    }

    const allocations = this.#database.prepare(`
      SELECT plan_id, id, category, name, amount_cents
      FROM paycheck_allocations
      WHERE account_id = ? ORDER BY plan_id, position
    `).all(id)
    const allocationsByPlan = new Map()
    for (const allocation of allocations) {
      const planAllocations = allocationsByPlan.get(allocation.plan_id) ?? []
      planAllocations.push({
        id: allocation.id,
        category: allocation.category,
        name: allocation.name,
        amountCents: allocation.amount_cents,
      })
      allocationsByPlan.set(allocation.plan_id, planAllocations)
    }
    return plans.map((plan) => ({
      id: plan.id,
      takeHomeCents: plan.take_home_cents,
      payday: plan.payday,
      frequency: plan.frequency,
      allocations: allocationsByPlan.get(plan.id) ?? [],
    }))
  }

  getFinancialAccounts(accountId) {
    const id = validateIdentifier(accountId, 'Account ID')
    return this.#database.prepare(`
      SELECT id, name, account_type, balance_cents, created_at, updated_at
      FROM personal_financial_accounts
      WHERE account_id = ?
      ORDER BY created_at, id
    `).all(id).map(toFinancialAccount)
  }

  createFinancialAccount(accountId, input) {
    const ownerId = validateIdentifier(accountId, 'Account ID')
    const financialAccount = validateFinancialAccountInput(input)
    const id = randomUUID()
    const createdAt = new Date().toISOString()
    withTransaction(this.#database, () => {
      this.#database.prepare(`
        INSERT INTO personal_financial_accounts (
          id, account_id, name, account_type, balance_cents, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        ownerId,
        financialAccount.name,
        financialAccount.type,
        financialAccount.balanceCents,
        createdAt,
        createdAt,
      )
    })
    return {
      id,
      ...financialAccount,
      createdAt,
      updatedAt: createdAt,
    }
  }

  updateFinancialAccount(accountId, financialAccountId, input) {
    const ownerId = validateIdentifier(accountId, 'Account ID')
    const id = validateIdentifier(financialAccountId, 'Financial account ID')
    const financialAccount = validateFinancialAccountInput(input)
    const updatedAt = new Date().toISOString()
    return withTransaction(this.#database, () => {
      const result = this.#database.prepare(`
        UPDATE personal_financial_accounts
        SET name = ?, account_type = ?, balance_cents = ?, updated_at = ?
        WHERE id = ? AND account_id = ?
      `).run(
        financialAccount.name,
        financialAccount.type,
        financialAccount.balanceCents,
        updatedAt,
        id,
        ownerId,
      )
      if (result.changes === 0) {
        return null
      }
      return toFinancialAccount(this.#database.prepare(`
        SELECT id, name, account_type, balance_cents, created_at, updated_at
        FROM personal_financial_accounts
        WHERE id = ? AND account_id = ?
      `).get(id, ownerId))
    })
  }

  deleteFinancialAccount(accountId, financialAccountId) {
    const ownerId = validateIdentifier(accountId, 'Account ID')
    const id = validateIdentifier(financialAccountId, 'Financial account ID')
    return withTransaction(this.#database, () => {
      const result = this.#database.prepare(`
        DELETE FROM personal_financial_accounts
        WHERE id = ? AND account_id = ?
      `).run(id, ownerId)
      return result.changes > 0
    })
  }

  close() {
    this.#database.close()
  }
}

function openAccountDatabase(databasePath) {
  if (typeof databasePath !== 'string' || !path.isAbsolute(databasePath)) {
    throw new TypeError('Database path must be an absolute path.')
  }
  mkdirSync(path.dirname(databasePath), { recursive: true, mode: 0o700 })
  const database = new DatabaseSync(databasePath)
  try {
    if (process.platform !== 'win32') {
      chmodSync(databasePath, 0o600)
    }
    database.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;')
    migrate(database)
    return new AccountDatabase(database)
  } catch (error) {
    database.close()
    throw error
  }
}

module.exports = { openAccountDatabase }
