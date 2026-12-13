import type { PaycheckPlan } from './paycheck'
import type { PersonalProfile } from './profile'
import type { FinancialAccount, FinancialAccountInput } from './financialAccount'

export interface PublicAccount {
  email: string
  createdAt: string
}

export interface AuthSession {
  sessionToken: string
  account: PublicAccount
  profile: PersonalProfile
  plans: PaycheckPlan[]
  financialAccounts: FinancialAccount[]
}

export interface PersonalData {
  profile: PersonalProfile
  plans: PaycheckPlan[]
}

export interface FinoraApi {
  register(input: {
    email: string
    preferredName: string
    password: string
  }): Promise<AuthSession>
  login(input: { email: string; password: string }): Promise<AuthSession>
  getSession(): Promise<AuthSession | null>
  logout(sessionToken: string): Promise<void>
  savePersonalData(sessionToken: string, data: PersonalData): Promise<void>
  createFinancialAccount(
    sessionToken: string,
    input: FinancialAccountInput,
  ): Promise<FinancialAccount[]>
  updateFinancialAccount(
    sessionToken: string,
    accountId: string,
    input: FinancialAccountInput,
  ): Promise<FinancialAccount[]>
  deleteFinancialAccount(
    sessionToken: string,
    accountId: string,
  ): Promise<FinancialAccount[]>
}

declare global {
  interface Window {
    finora?: FinoraApi
  }
}
