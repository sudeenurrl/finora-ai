import { AlertCircle, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { FinancialAccountIcon } from '../components/FinancialAccountIcon'
import { formatCents } from '../lib/paycheckCalculations'
import {
  calculateFinancialAccountSummary,
  formatFinancialBalanceInput,
  getFinancialAccountTypeLabel,
  parseFinancialBalanceToCents,
  validateFinancialAccountName,
} from '../lib/financialAccounts'
import {
  FINANCIAL_ACCOUNT_TYPES,
  type FinancialAccount,
  type FinancialAccountInput,
  type FinancialAccountType,
} from '../types/financialAccount'

interface PersonalAccountsPageProps {
  accounts: FinancialAccount[]
  saveStatus: 'saved' | 'saving' | 'error'
  onCreateAccount: (input: FinancialAccountInput) => Promise<void>
  onUpdateAccount: (accountId: string, input: FinancialAccountInput) => Promise<void>
  onDeleteAccount: (accountId: string) => Promise<void>
}

const ACCOUNT_TYPE_OPTIONS: Array<{ value: FinancialAccountType; label: string }> = [
  { value: 'checking', label: 'Checking' },
  { value: 'savings', label: 'Savings' },
  { value: 'cash', label: 'Cash' },
  { value: 'credit-card', label: 'Credit card' },
  { value: 'investment', label: 'Investment' },
]

export function PersonalAccountsPage({
  accounts,
  saveStatus,
  onCreateAccount,
  onUpdateAccount,
  onDeleteAccount,
}: PersonalAccountsPageProps) {
  const reduceMotion = useReducedMotion()
  const [formOpen, setFormOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<FinancialAccount | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState<FinancialAccountType>('checking')
  const [balance, setBalance] = useState('')
  const [errors, setErrors] = useState<{ name?: string; balance?: string; form?: string }>({})
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const summary = calculateFinancialAccountSummary(accounts)

  const resetForm = () => {
    setFormOpen(false)
    setEditingAccount(null)
    setName('')
    setType('checking')
    setBalance('')
    setErrors({})
  }

  const openNewAccount = () => {
    setEditingAccount(null)
    setName('')
    setType('checking')
    setBalance('')
    setErrors({})
    setActionError('')
    setFormOpen(true)
  }

  const openEditAccount = (account: FinancialAccount) => {
    setEditingAccount(account)
    setName(account.name)
    setType(account.type)
    setBalance(formatFinancialBalanceInput(account.balanceCents))
    setErrors({})
    setActionError('')
    setFormOpen(true)
  }

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: typeof errors = {}
    let normalizedName = ''
    let balanceCents = 0
    try {
      normalizedName = validateFinancialAccountName(name)
    } catch (error) {
      nextErrors.name = error instanceof Error ? error.message : 'Enter a valid account name.'
    }
    try {
      balanceCents = parseFinancialBalanceToCents(balance)
    } catch (error) {
      nextErrors.balance = error instanceof Error ? error.message : 'Enter a valid balance.'
    }
    setErrors(nextErrors)
    setActionError('')
    if (Object.keys(nextErrors).length > 0) return

    setBusy(true)
    try {
      const input: FinancialAccountInput = { name: normalizedName, type, balanceCents }
      if (editingAccount) {
        await onUpdateAccount(editingAccount.id, input)
      } else {
        await onCreateAccount(input)
      }
      resetForm()
    } catch (error) {
      setErrors({
        form: error instanceof Error ? error.message : 'The account could not be saved. Try again.',
      })
    } finally {
      setBusy(false)
    }
  }

  const deleteAccount = async (account: FinancialAccount) => {
    const confirmed = window.confirm(
      `Delete "${account.name}"? This removes its manually entered balance from Personal Mode.`,
    )
    if (!confirmed) return

    setBusy(true)
    setActionError('')
    try {
      await onDeleteAccount(account.id)
      if (editingAccount?.id === account.id) resetForm()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'The account could not be deleted. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.div
      className="page-content detail-page personal-accounts-page"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.24 }}
    >
      <div className="personal-accounts-heading">
        <div className="overview-intro">
          <h1>Personal financial accounts</h1>
          <p>Manually maintain the balances that matter to you.</p>
          <span className="manual-balance-badge"><i /> MANUAL · NOT BANK CONNECTED</span>
        </div>
        <button className="primary-button" type="button" onClick={openNewAccount} disabled={busy}>
          <Plus size={16} aria-hidden="true" />
          Add Account
        </button>
      </div>

      <section className="financial-account-summary-grid" aria-label="Personal account summary">
        <SummaryCard label="Total assets" cents={summary.totalAssetsCents} accent="violet" />
        <SummaryCard label="Total liabilities" cents={summary.totalLiabilitiesCents} accent="warning" />
        <SummaryCard label="Net worth" cents={summary.netWorthCents} accent="cyan" />
        <SummaryCard label="Accounts" value={String(summary.accountCount)} accent="neutral" />
      </section>

      <p className="account-balance-guidance">
        Positive credit-card balances count as debt; a negative card balance is an overpayment and counts as an asset.
        Negative balances on other account types count as liabilities.
      </p>

      {actionError && (
        <p className="account-action-error" role="alert">
          <AlertCircle size={15} aria-hidden="true" /> {actionError}
        </p>
      )}

      <div className="account-save-status" role="status" aria-live="polite">
        {saveStatus === 'saving' && 'Saving account changes…'}
        {saveStatus === 'saved' && 'Account information is saved on this device.'}
        {saveStatus === 'error' && 'Account changes could not be saved. Try again.'}
      </div>

      {formOpen && (
        <section className="surface-card financial-account-form-card" aria-labelledby="account-form-title">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">{editingAccount ? 'UPDATE DETAILS' : 'NEW PERSONAL ACCOUNT'}</span>
              <h2 id="account-form-title">{editingAccount ? 'Edit account' : 'Add an account'}</h2>
            </div>
            <Wallet size={18} aria-hidden="true" />
          </div>
          <form className="financial-account-form" onSubmit={submitForm} noValidate>
            <label className="form-field" htmlFor="financial-account-name">
              <span>Account name</span>
              <input
                id="financial-account-name"
                type="text"
                autoComplete="off"
                maxLength={60}
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  setErrors((current) => ({ ...current, name: undefined, form: undefined }))
                }}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'financial-account-name-error' : 'financial-account-name-help'}
                disabled={busy}
                required
              />
              {errors.name
                ? <span className="field-error" id="financial-account-name-error">{errors.name}</span>
                : <span className="field-help" id="financial-account-name-help">Use a name that helps you recognize it.</span>}
            </label>

            <div className="financial-account-form-row">
              <label className="form-field" htmlFor="financial-account-type">
                <span>Account type</span>
                <select
                  id="financial-account-type"
                  value={type}
                  onChange={(event) => {
                    const selectedType = FINANCIAL_ACCOUNT_TYPES.find((value) => value === event.target.value)
                    if (selectedType) setType(selectedType)
                  }}
                  disabled={busy}
                >
                  {ACCOUNT_TYPE_OPTIONS.map((option) => (
                    <option value={option.value} key={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
              <label className="form-field" htmlFor="financial-account-balance">
                <span>Current balance</span>
                <span className="money-input-wrap financial-account-money-input">
                  <span aria-hidden="true">$</span>
                  <input
                    id="financial-account-balance"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={balance}
                    onChange={(event) => {
                      setBalance(event.target.value)
                      setErrors((current) => ({ ...current, balance: undefined, form: undefined }))
                    }}
                    aria-invalid={Boolean(errors.balance)}
                    aria-describedby={errors.balance
                      ? 'financial-account-balance-error'
                      : 'financial-account-balance-help'}
                    disabled={busy}
                    required
                  />
                </span>
                {errors.balance
                  ? <span className="field-error" id="financial-account-balance-error">{errors.balance}</span>
                  : (
                    <span className="field-help" id="financial-account-balance-help">
                      {type === 'credit-card'
                        ? 'Positive is debt owed; enter an overpayment as a negative amount.'
                        : 'Enter a negative amount for an overdraft or balance owed.'}
                    </span>
                  )}
              </label>
            </div>

            {errors.form && <p className="account-action-error" role="alert">{errors.form}</p>}
            <div className="financial-account-form-actions">
              <button className="secondary-button" type="button" onClick={resetForm} disabled={busy}>
                Cancel
              </button>
              <button className="primary-button" type="submit" disabled={busy}>
                {busy ? 'Saving…' : editingAccount ? 'Save changes' : 'Add account'}
              </button>
            </div>
          </form>
        </section>
      )}

      {accounts.length === 0 ? (
        <section className="paycheck-empty-state surface-card financial-accounts-empty">
          <span className="paycheck-empty-icon"><Wallet size={22} aria-hidden="true" /></span>
          <span className="panel-kicker">YOUR PERSONAL ACCOUNTS</span>
          <h2>No accounts yet</h2>
          <p>Add manually maintained accounts to see your assets, liabilities, and net worth. No bank data is imported.</p>
          {!formOpen && (
            <button className="primary-button" type="button" onClick={openNewAccount} disabled={busy}>
              <Plus size={16} aria-hidden="true" /> Add your first account
            </button>
          )}
        </section>
      ) : (
        <div className="account-grid personal-account-grid">
          {accounts.map((account, index) => (
            <motion.article
              className={`account-card personal-account-card account-card-${account.type}`}
              key={account.id}
              initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.24, delay: reduceMotion ? 0 : index * 0.035 }}
            >
              <div className="account-card-top">
                <FinancialAccountIcon type={account.type} />
                <div className="financial-account-actions">
                  <button
                    className="icon-button"
                    type="button"
                    aria-label={`Edit ${account.name}`}
                    title={`Edit ${account.name}`}
                    onClick={() => openEditAccount(account)}
                    disabled={busy}
                  >
                    <Pencil size={14} aria-hidden="true" />
                  </button>
                  <button
                    className="icon-button financial-account-delete"
                    type="button"
                    aria-label={`Delete ${account.name}`}
                    title={`Delete ${account.name}`}
                    onClick={() => void deleteAccount(account)}
                    disabled={busy}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <span className="account-institution">PERSONAL · {getFinancialAccountTypeLabel(account.type).toUpperCase()}</span>
              <h2>{account.name}</h2>
              <strong className={account.balanceCents < 0 ? 'financial-account-negative' : undefined}>
                {formatCents(account.balanceCents)}
              </strong>
              <span className="financial-account-manual-label">Manually maintained</span>
            </motion.article>
          ))}
        </div>
      )}
    </motion.div>
  )
}

function SummaryCard({
  label,
  cents,
  value,
  accent,
}: {
  label: string
  cents?: number
  value?: string
  accent: string
}) {
  return (
    <article className={`paycheck-summary-card summary-${accent}`}>
      <span>{label}</span>
      <strong>{cents === undefined ? value : formatCents(cents)}</strong>
      <small>{label === 'Accounts' ? 'Manually maintained' : 'Current recorded balance'}</small>
    </article>
  )
}
