import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import './App.css'
import { DashboardHeader } from './components/DashboardHeader'
import { Sidebar } from './components/Sidebar'
import { WelcomeScreen } from './components/WelcomeScreen'
import { NAVIGATION_ITEMS } from './data/navigation'
import { AccountsPage } from './pages/AccountsPage'
import { GoalsPage } from './pages/GoalsPage'
import { OverviewPage } from './pages/OverviewPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { SettingsPage } from './pages/SettingsPage'
import { TransactionsPage } from './pages/TransactionsPage'
import type { PageId, Theme } from './types/finance'

function getSavedTheme(): Theme {
  const savedTheme = localStorage.getItem('finora-theme')
  return savedTheme === 'light' ? 'light' : 'dark'
}

function App() {
  const [theme, setTheme] = useState<Theme>(getSavedTheme)
  const [started, setStarted] = useState(false)
  const [activePage, setActivePage] = useState<PageId>('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    localStorage.setItem('finora-theme', theme)
    document.documentElement.dataset.theme = theme
  }, [theme])

  const toggleTheme = () => {
    setTheme((currentTheme) => currentTheme === 'dark' ? 'light' : 'dark')
  }

  const renderPage = () => {
    switch (activePage) {
      case 'overview':
        return <OverviewPage onNavigate={setActivePage} />
      case 'transactions':
        return <TransactionsPage />
      case 'accounts':
        return <AccountsPage />
      case 'goals':
        return <GoalsPage />
      case 'settings':
        return <SettingsPage theme={theme} onToggleTheme={toggleTheme} />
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
          <WelcomeScreen key="welcome" onGetStarted={() => setStarted(true)} />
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
              onReturnHome={() => setStarted(false)}
            />
            <div className="dashboard-main">
              <DashboardHeader
                activePage={activePage}
                theme={theme}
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
