import { ChevronLeft, ChevronRight, LogOut } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { NAVIGATION_ITEMS } from '../data/navigation'
import type { PageId, Theme } from '../types/finance'
import { ThemeToggle } from './ThemeToggle'

interface SidebarProps {
  activePage: PageId
  collapsed: boolean
  theme: Theme
  onNavigate: (page: PageId) => void
  onToggleCollapsed: () => void
  onToggleTheme: () => void
  onReturnHome: () => void
}

export function Sidebar({
  activePage,
  collapsed,
  theme,
  onNavigate,
  onToggleCollapsed,
  onToggleTheme,
  onReturnHome,
}: SidebarProps) {
  const reduceMotion = useReducedMotion()
  const primaryItems = NAVIGATION_ITEMS.slice(0, 7)
  const secondaryItems = NAVIGATION_ITEMS.slice(7, 8)
  const settingsItem = NAVIGATION_ITEMS[8]

  return (
    <motion.aside
      className={`sidebar${collapsed ? ' sidebar-collapsed' : ''}`}
      animate={{ width: collapsed ? 82 : 248 }}
      transition={{ duration: reduceMotion ? 0 : 0.25, ease: 'easeInOut' }}
    >
      <button className="sidebar-brand" type="button" onClick={onReturnHome} title="Return to welcome">
        <span className="brand-mark" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        {!collapsed && (
          <span className="sidebar-wordmark">
            finora<span>.ai</span>
          </span>
        )}
      </button>

      <div className="sidebar-caption">{!collapsed && 'YOUR SPACE'}</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {primaryItems.map((item, index) => {
          const Icon = item.icon
          const isActive = item.id === activePage
          return (
            <motion.button
              key={item.id}
              className={`nav-item${isActive ? ' nav-item-active' : ''}`}
              type="button"
              onClick={() => onNavigate(item.id)}
              title={collapsed ? item.label : undefined}
              aria-current={isActive ? 'page' : undefined}
              initial={false}
              whileHover={reduceMotion ? undefined : { x: 2 }}
              whileTap={reduceMotion ? undefined : { scale: 0.98 }}
              transition={{ duration: reduceMotion ? 0 : 0.16 }}
            >
              {isActive && (
                <motion.span
                  className="nav-active-indicator"
                  layoutId="active-navigation-indicator"
                  transition={{ duration: reduceMotion ? 0 : 0.22 }}
                />
              )}
              <Icon size={18} strokeWidth={isActive ? 2 : 1.8} aria-hidden="true" />
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && index === 0 && <span className="nav-live-dot" />}
            </motion.button>
          )
        })}
      </nav>

      {!collapsed && <div className="sidebar-caption sidebar-caption-secondary">YOUR TOOLS</div>}
      <nav className="sidebar-nav sidebar-nav-secondary" aria-label="Additional navigation">
        {secondaryItems.map((item) => {
          const Icon = item.icon
          const isActive = item.id === activePage
          return (
            <motion.button
              key={item.id}
              className={`nav-item${isActive ? ' nav-item-active' : ''}`}
              type="button"
              onClick={() => onNavigate(item.id)}
              title={collapsed ? item.label : undefined}
              aria-current={isActive ? 'page' : undefined}
              whileHover={reduceMotion ? undefined : { x: 2 }}
              whileTap={reduceMotion ? undefined : { scale: 0.98 }}
            >
              {isActive && (
                <motion.span
                  className="nav-active-indicator"
                  layoutId="active-navigation-indicator"
                  transition={{ duration: reduceMotion ? 0 : 0.22 }}
                />
              )}
              <Icon size={18} strokeWidth={isActive ? 2 : 1.8} aria-hidden="true" />
              {!collapsed && <span>{item.label}</span>}
            </motion.button>
          )
        })}
      </nav>

      <div className="sidebar-spacer" />
      <div className="sidebar-bottom">
        {settingsItem && (
          <motion.button
            className={`nav-item${settingsItem.id === activePage ? ' nav-item-active' : ''}`}
            type="button"
            onClick={() => onNavigate(settingsItem.id)}
            title={collapsed ? settingsItem.label : undefined}
            aria-current={settingsItem.id === activePage ? 'page' : undefined}
            whileHover={reduceMotion ? undefined : { x: 2 }}
          >
            {settingsItem.id === activePage && (
              <motion.span
                className="nav-active-indicator"
                layoutId="active-navigation-indicator"
              />
            )}
            <settingsItem.icon size={18} aria-hidden="true" />
            {!collapsed && <span>{settingsItem.label}</span>}
          </motion.button>
        )}
        {collapsed ? (
          <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
        ) : (
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        )}
        <motion.button
          className="nav-item sidebar-return"
          type="button"
          onClick={onReturnHome}
          title={collapsed ? 'Return to welcome' : undefined}
          whileHover={reduceMotion ? undefined : { x: 2 }}
        >
          <LogOut size={18} aria-hidden="true" />
          {!collapsed && <span>Welcome screen</span>}
        </motion.button>
      </div>

      <button
        className="sidebar-collapse"
        type="button"
        onClick={onToggleCollapsed}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
      </button>
    </motion.aside>
  )
}
