import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'
import { AuthScreen, type AuthMode } from './components/AuthScreen'
import { DashboardHeader } from './components/DashboardHeader'
import { OnboardingFlow } from './components/OnboardingFlow'
import { Sidebar } from './components/Sidebar'
import { WelcomeScreen } from './components/WelcomeScreen'
import { NAVIGATION_ITEMS } from './data/navigation'
import { AccountsPage } from './pages/AccountsPage'
import { GoalsPage } from './pages/GoalsPage'
import { OverviewPage } from './pages/OverviewPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { SettingsPage } from './pages/SettingsPage'
import { TransactionsPage } from './pages/TransactionsPage'
import type { AuthSession, FinoraApi, PublicAccount } from './types/auth'
import type { FinancialMode, PageId, Theme } from './types/finance'
import type { PaycheckPlan } from './types/paycheck'
import type { PersonalProfile } from './types/profile'
import type { FinancialAccount, FinancialAccountInput } from './types/financialAccount'
import { PaycheckPlannerPage } from './pages/PaycheckPlannerPage'
import { PersonalModePrompt } from './pages/PersonalModePrompt'
import { PersonalOverviewPage } from './pages/PersonalOverviewPage'
import { PersonalEmptyPage } from './pages/PersonalEmptyPage'
import { PersonalAccountsPage } from './pages/PersonalAccountsPage'
import { getAvatarInitials } from './lib/onboarding'
import {
  createPersonalSaveQueue,
  type PersonalSaveQueue,
} from './lib/personalPersistence'

type SaveStatus = 'saved' | 'saving' | 'error'

function getSavedTheme(): Theme {
  const savedTheme = localStorage.getItem('finora-theme')
  return savedTheme === 'light' ? 'light' : 'dark'
}

function App() {
  const [theme, setTheme] = useState<Theme>(getSavedTheme)
  const [authReady, setAuthReady] = useState(false)
  const [started, setStarted] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)
  const [authLoadError, setAuthLoadError] = useState('')
  const [activePage, setActivePage] = useState<PageId>('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [dataMode, setDataMode] = useState<FinancialMode>('demo')
  const [account, setAccount] = useState<PublicAccount | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const [accountSaveStatus, setAccountSaveStatus] = useState<SaveStatus>('saved')
  const [financialAccounts, setFinancialAccounts] = useState<FinancialAccount[]>([])
  const [paycheckPlans, setPaycheckPlans] = useState<PaycheckPlan[]>([])
  const [personalProfile, setPersonalProfile] = useState<PersonalProfile>({
    firstName: '',
    priorities: [],
  })
  const accountRef = useRef<PublicAccount | null>(null)
  const sessionTokenRef = useRef<string | null>(null)
  const financialAccountSessionEpochRef = useRef(0)
  const financialAccountMutationQueueRef = useRef<Promise<void>>(Promise.resolve())
  const profileRef = useRef(personalProfile)
  const plansRef = useRef(paycheckPlans)
  const [persistenceQueue] = useState<PersonalSaveQueue>(() =>
    createPersonalSaveQueue(
      async (token, data) => {
        if (!window.finora) throw new Error('The local database is unavailable.')
        await window.finora.savePersonalData(token, data)
      },
      setSaveStatus,
    ),
  )
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    localStorage.setItem('finora-theme', theme)
    document.documentElement.dataset.theme = theme
  }, [theme])

  const invalidatePendingWrites = useCallback(() => {
    persistenceQueue.invalidate()
  }, [persistenceQueue])

  const activateSession = useCallback((session: AuthSession) => {
    invalidatePendingWrites()
    accountRef.current = session.account
    sessionTokenRef.current = session.sessionToken
    financialAccountSessionEpochRef.current += 1
    profileRef.current = session.profile
    plansRef.current = session.plans
    setAccount(session.account)
    setFinancialAccounts(session.financialAccounts)
    setAccountSaveStatus('saved')
    setPersonalProfile(session.profile)
    setPaycheckPlans(session.plans)
    setSaveStatus('saved')
  }, [invalidatePendingWrites])

  useEffect(() => {
    let active = true
    const restoreCurrentProcessSession = async () => {
      try {
        const savedSession = await window.finora?.getSession()
        if (active && savedSession) {
          activateSession(savedSession)
          setDataMode('personal')
          setActivePage('overview')
          setStarted(true)
        }
      } catch {
        if (active) {
          setAuthLoadError('Unable to access the local account store. Please try again or choose Explore Demo.')
          setAuthMode('login')
        }
      } finally {
        if (active) setAuthReady(true)
      }
    }

    void restoreCurrentProcessSession()
    return () => {
      active = false
    }
  }, [activateSession])

  const queuePersonalSave = useCallback((profile: PersonalProfile, plans: PaycheckPlan[]) => {
    const token = sessionTokenRef.current
    if (!token || !window.finora) return
    void persistenceQueue.enqueue(token, { profile, plans })
  }, [persistenceQueue])

  const commitProfile = useCallback((profile: PersonalProfile) => {
    profileRef.current = profile
    setPersonalProfile(profile)
    queuePersonalSave(profile, plansRef.current)
  }, [queuePersonalSave])

  const performFinancialAccountMutation = async (
    operation: (api: FinoraApi, token: string) => Promise<FinancialAccount[]>,
  ) => {
    const api = window.finora
    const token = sessionTokenRef.current
    if (!api || !token) {
      throw new Error('Sign in to manage personal financial accounts.')
    }

    const sessionEpoch = financialAccountSessionEpochRef.current
    const mutation = financialAccountMutationQueueRef.current.then(async () => {
      if (
        sessionEpoch !== financialAccountSessionEpochRef.current ||
        token !== sessionTokenRef.current
      ) {
        return
      }
      setAccountSaveStatus('saving')
      try {
        const updatedAccounts = await operation(api, token)
        if (
          sessionEpoch !== financialAccountSessionEpochRef.current ||
          token !== sessionTokenRef.current
        ) {
          return
        }
        setFinancialAccounts(updatedAccounts)
        setAccountSaveStatus('saved')
      } catch (error) {
        if (
          sessionEpoch !== financialAccountSessionEpochRef.current ||
          token !== sessionTokenRef.current
        ) {
          return
        }
        setAccountSaveStatus('error')
        throw error instanceof Error
          ? error
          : new Error('The financial account change could not be completed.')
      }
    })
    financialAccountMutationQueueRef.current = mutation.then(
      () => undefined,
      () => undefined,
    )
    return mutation
  }

  const createFinancialAccount = (input: FinancialAccountInput) =>
    performFinancialAccountMutation((api, token) => api.createFinancialAccount(token, input))

  const updateFinancialAccount = (accountId: string, input: FinancialAccountInput) =>
    performFinancialAccountMutation((api, token) =>
      api.updateFinancialAccount(token, accountId, input),
    )

  const deleteFinancialAccount = (accountId: string) =>
    performFinancialAccountMutation((api, token) => api.deleteFinancialAccount(token, accountId))

  const commitPlans = useCallback((plans: PaycheckPlan[]) => {
    plansRef.current = plans
    setPaycheckPlans(plans)
    queuePersonalSave(profileRef.current, plans)
  }, [queuePersonalSave])

  const savePaycheckPlan = (plan: PaycheckPlan) => {
    const exists = plansRef.current.some((existing) => existing.id === plan.id)
    const nextPlans = exists
      ? plansRef.current.map((existing) => existing.id === plan.id ? plan : existing)
      : [...plansRef.current, plan]
    commitPlans(nextPlans)
  }

  const updatePaycheckPlan = (plan: PaycheckPlan) => {
    commitPlans(plansRef.current.map((existing) => existing.id === plan.id ? plan : existing))
  }

  const deletePaycheckPlan = (planId: string) => {
    commitPlans(plansRef.current.filter((plan) => plan.id !== planId))
  }

  const completePersonalOnboarding = async (
    profile: PersonalProfile,
    plans: PaycheckPlan[],
  ) => {
    const token = sessionTokenRef.current
    if (!token || !window.finora) {
      throw new Error('You must sign in before saving personal information.')
    }

    persistenceQueue.invalidate()
    setSaveStatus('saving')
    try {
      await window.finora.savePersonalData(token, { profile, plans })
      if (sessionTokenRef.current !== token) {
        throw new Error('Your sign-in changed before the information could be saved.')
      }
      profileRef.current = profile
      plansRef.current = plans
      setPersonalProfile(profile)
      setPaycheckPlans(plans)
      setSaveStatus('saved')
      setDataMode('personal')
      setActivePage('overview')
      setShowOnboarding(false)
      setStarted(true)
    } catch (error) {
      setSaveStatus('error')
      throw error
    }
  }

  const handleAuthenticated = async (session: AuthSession, isNewAccount: boolean) => {
    activateSession(session)
    setAuthLoadError('')
    setDataMode('personal')
    setActivePage('overview')
    setAuthMode(null)
    if (isNewAccount) {
      setShowOnboarding(true)
      setStarted(false)
    } else {
      setShowOnboarding(false)
      setStarted(true)
    }
  }

  const logout = async () => {
    const token = sessionTokenRef.current
    if (!token || !window.finora) {
      throw new Error('No active account session is available.')
    }
    await window.finora.logout(token)
    invalidatePendingWrites()
    financialAccountSessionEpochRef.current += 1
    accountRef.current = null
    sessionTokenRef.current = null
    profileRef.current = { firstName: '', priorities: [] }
    plansRef.current = []
    setAccount(null)
    setFinancialAccounts([])
    setAccountSaveStatus('saved')
    setPersonalProfile(profileRef.current)
    setPaycheckPlans([])
    setSaveStatus('saved')
    setDataMode('demo')
    setActivePage('overview')
    setShowOnboarding(false)
    setAuthMode(null)
    setStarted(false)
  }

  const toggleTheme = () => {
    setTheme((currentTheme) => currentTheme === 'dark' ? 'light' : 'dark')
  }

  const requestPersonalMode = () => {
    if (accountRef.current) {
      setDataMode('personal')
      return
    }
    setAuthMode('login')
    setStarted(false)
  }

  const renderPage = () => {
    if (dataMode === 'personal' && account) {
      switch (activePage) {
        case 'overview':
          return (
            <PersonalOverviewPage
              plans={paycheckPlans}
              profile={personalProfile}
              accounts={financialAccounts}
              saveStatus={saveStatus}
              onAddPaycheck={() => setActivePage('paycheck-planner')}
              onEditProfile={() => setActivePage('settings')}
              onViewAccounts={() => setActivePage('accounts')}
            />
          )
        case 'paycheck-planner':
          return (
            <PaycheckPlannerPage
              plans={paycheckPlans}
              saveStatus={saveStatus}
              onSavePlan={savePaycheckPlan}
              onUpdatePlan={updatePaycheckPlan}
              onDeletePlan={deletePaycheckPlan}
            />
          )
        case 'accounts':
          return (
            <PersonalAccountsPage
              accounts={financialAccounts}
              saveStatus={accountSaveStatus}
              onCreateAccount={createFinancialAccount}
              onUpdateAccount={updateFinancialAccount}
              onDeleteAccount={deleteFinancialAccount}
            />
          )
        case 'settings':
          return (
            <SettingsPage
              theme={theme}
              onToggleTheme={toggleTheme}
              mode={dataMode}
              profile={personalProfile}
              onSaveProfile={commitProfile}
              account={dataMode === 'personal' ? account : null}
              saveStatus={saveStatus}
              onLogout={logout}
            />
          )
        default:
          return (
            <PersonalEmptyPage
              pageId={activePage}
              onNavigate={setActivePage}
            />
          )
      }
    }

    switch (activePage) {
      case 'overview':
        return <OverviewPage onNavigate={setActivePage} />
      case 'paycheck-planner':
        return <PersonalModePrompt onSwitch={requestPersonalMode} />
      case 'transactions':
        return <TransactionsPage />
      case 'accounts':
        return <AccountsPage />
      case 'goals':
        return <GoalsPage />
      case 'settings':
        return (
          <SettingsPage
            theme={theme}
            onToggleTheme={toggleTheme}
            mode={dataMode}
            profile={personalProfile}
            onSaveProfile={commitProfile}
            account={dataMode === 'personal' ? account : null}
            saveStatus={saveStatus}
            onLogout={logout}
          />
        )
      default: {
        const page = NAVIGATION_ITEMS.find((item) => item.id === activePage)
        return page ? <PlaceholderPage item={page} /> : null
      }
    }
  }

  const beginRegistration = () => {
    if (accountRef.current) {
      setShowOnboarding(true)
      return
    }
    setAuthMode('register')
  }

  if (!authReady) {
    return <div className="app-loading" role="status">Opening your local workspace…</div>
  }

  return (
    <div className={`app-root theme-${theme}`}>
      <AnimatePresence mode="wait" initial={false}>
        {!started ? (
          showOnboarding && account ? (
            <OnboardingFlow
              key="onboarding"
              initialProfile={personalProfile}
              existingPlans={paycheckPlans}
              onComplete={completePersonalOnboarding}
              onCancel={() => {
                setShowOnboarding(false)
                setStarted(true)
              }}
            />
          ) : authMode ? (
            <AuthScreen
              key={`auth-${authMode}`}
              mode={authMode}
              available={Boolean(window.finora)}
              initialError={authLoadError}
              onModeChange={setAuthMode}
              onBack={() => {
                setAuthMode(null)
                setAuthLoadError('')
              }}
              onAuthenticated={handleAuthenticated}
            />
          ) : (
            <WelcomeScreen
              key="welcome"
              onGetStarted={beginRegistration}
              onLogIn={() => {
                setAuthLoadError('')
                setAuthMode('login')
              }}
              onExploreDemo={() => {
                setDataMode('demo')
                setActivePage('overview')
                setShowOnboarding(false)
                setStarted(true)
              }}
            />
          )
        ) : (
          <motion.div
            className="dashboard-layout"
            key="dashboard"
            initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.3, ease: 'easeOut' }}
          >
            <Sidebar
              activePage={activePage}
              collapsed={sidebarCollapsed}
              theme={theme}
              onNavigate={setActivePage}
              onToggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)}
              onToggleTheme={toggleTheme}
              onReturnHome={() => {
                setShowOnboarding(false)
                setAuthMode(null)
                setStarted(false)
              }}
            />
            <div className="dashboard-main">
              <DashboardHeader
                activePage={activePage}
                dataMode={dataMode}
                theme={theme}
                onModeChange={(mode) => {
                  if (mode === 'personal' && !accountRef.current) {
                    setAuthMode('login')
                    setStarted(false)
                    return
                  }
                  setDataMode(mode)
                }}
                personalName={personalProfile.firstName}
                personalInitials={getAvatarInitials(personalProfile.firstName)}
                account={dataMode === 'personal' ? account : null}
                saveStatus={saveStatus}
                onToggleTheme={toggleTheme}
                onLogout={logout}
              />
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  className="page-transition"
                  key={activePage}
                  initial={{ opacity: 0, y: reduceMotion ? 0 : 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: reduceMotion ? 0 : -4 }}
                  transition={{ duration: reduceMotion ? 0 : 0.18 }}
                >
                  {renderPage()}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default App
