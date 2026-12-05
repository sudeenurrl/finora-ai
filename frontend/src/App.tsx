import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import './App.css'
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
import type { FinancialMode, PageId, Theme } from './types/finance'
import type { PaycheckPlan } from './types/paycheck'
import type { PersonalProfile } from './types/profile'
import { PaycheckPlannerPage } from './pages/PaycheckPlannerPage'
import { PersonalModePrompt } from './pages/PersonalModePrompt'
import { PersonalOverviewPage } from './pages/PersonalOverviewPage'
import { PersonalEmptyPage } from './pages/PersonalEmptyPage'
import { getAvatarInitials } from './lib/onboarding'

function getSavedTheme(): Theme {
  const savedTheme = localStorage.getItem('finora-theme')
  return savedTheme === 'light' ? 'light' : 'dark'
}

function App() {
  const [theme, setTheme] = useState<Theme>(getSavedTheme)
  const [started, setStarted] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [activePage, setActivePage] = useState<PageId>('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [dataMode, setDataMode] = useState<FinancialMode>('demo')
  const [paycheckPlans, setPaycheckPlans] = useState<PaycheckPlan[]>([])
  const [personalProfile, setPersonalProfile] = useState<PersonalProfile>({
    firstName: '',
    priorities: [],
  })
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    localStorage.setItem('finora-theme', theme)
    document.documentElement.dataset.theme = theme
  }, [theme])

  const toggleTheme = () => {
    setTheme((currentTheme) => currentTheme === 'dark' ? 'light' : 'dark')
  }

  const savePaycheckPlan = (plan: PaycheckPlan) => {
    setPaycheckPlans((plans) => {
      const exists = plans.some((existing) => existing.id === plan.id)
      return exists
        ? plans.map((existing) => existing.id === plan.id ? plan : existing)
        : [...plans, plan]
    })
  }

  const updatePaycheckPlan = (plan: PaycheckPlan) => {
    setPaycheckPlans((plans) =>
      plans.map((existing) => existing.id === plan.id ? plan : existing),
    )
  }

  const deletePaycheckPlan = (planId: string) => {
    setPaycheckPlans((plans) => plans.filter((plan) => plan.id !== planId))
  }

  const completePersonalOnboarding = (
    profile: PersonalProfile,
    plans: PaycheckPlan[],
  ) => {
    setPersonalProfile(profile)
    setPaycheckPlans(plans)
    setDataMode('personal')
    setActivePage('overview')
    setShowOnboarding(false)
    setStarted(true)
  }

  const renderPage = () => {
    if (dataMode === 'personal') {
      switch (activePage) {
        case 'overview':
          return (
            <PersonalOverviewPage
              plans={paycheckPlans}
              profile={personalProfile}
              onAddPaycheck={() => setActivePage('paycheck-planner')}
              onEditProfile={() => setActivePage('settings')}
            />
          )
        case 'paycheck-planner':
          return (
            <PaycheckPlannerPage
              plans={paycheckPlans}
              onSavePlan={savePaycheckPlan}
              onUpdatePlan={updatePaycheckPlan}
              onDeletePlan={deletePaycheckPlan}
            />
          )
        case 'settings':
          return (
            <SettingsPage
              theme={theme}
              onToggleTheme={toggleTheme}
              mode={dataMode}
              profile={personalProfile}
              onSaveProfile={setPersonalProfile}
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
        return (
          <PersonalModePrompt onSwitch={() => setDataMode('personal')} />
        )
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
            onSaveProfile={setPersonalProfile}
          />
        )
      default: {
        const page = NAVIGATION_ITEMS.find((item) => item.id === activePage)
        return page ? <PlaceholderPage item={page} /> : null
      }
    }
  }

  return (
    <div className={`app-root theme-${theme}`}>
      <AnimatePresence mode="wait" initial={false}>
        {!started ? (
          showOnboarding ? (
            <OnboardingFlow
              key="onboarding"
              initialProfile={personalProfile}
              existingPlans={paycheckPlans}
              onComplete={completePersonalOnboarding}
              onCancel={() => setShowOnboarding(false)}
            />
          ) : (
            <WelcomeScreen
              key="welcome"
              onGetStarted={() => setShowOnboarding(true)}
              onExploreDemo={() => {
                setDataMode('demo')
                setActivePage('overview')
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
                setStarted(false)
              }}
            />
            <div className="dashboard-main">
              <DashboardHeader
                activePage={activePage}
                dataMode={dataMode}
                theme={theme}
                onModeChange={setDataMode}
                personalName={personalProfile.firstName}
                personalInitials={getAvatarInitials(personalProfile.firstName)}
                onToggleTheme={toggleTheme}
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
