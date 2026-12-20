import { Link } from 'react-router'
import {
  LayoutDashboard,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Palette,
  Sparkles,
  Sun,
  UserCircle,
  Users,
} from 'lucide-react'
import BrandMark from './BrandMark'
import { FONT_SANS as SANS } from '../lib/typography'
import { useTheme } from '../contexts/ThemeContext'

// Theme-aware sidebar palette — flips when ThemeContext toggles.
const C = {
  canvas:    'var(--db-canvas)',
  sidebarBg: 'var(--db-sidebar-bg)',
  surface:   'var(--db-surface)',
  ink:       'var(--db-ink)',
  inkSoft:   'var(--db-ink-soft)',
  sub:       'var(--db-sub)',
  subDim:    'var(--db-sub-dim)',
  hairline:  'var(--db-hairline)',
  hairlineHi:'var(--db-hairline-hi)',
  accent:    'var(--db-accent)',
  accentHi:  'var(--db-accent-hi)',
  accentSoft:'var(--db-accent-soft)',
  good:      'var(--db-good)',
  goodSoft:  'var(--db-good-soft)',
}


export const SIDEBAR_NAV_ITEMS = [
  { id: 'dashboard',    label: 'Home',         icon: LayoutDashboard },
  { id: 'find-leads',   label: 'Find Leads',   icon: Sparkles },
  { id: 'leads',        label: 'Leads',        icon: Users },
  { id: 'templates',    label: 'Templates',    icon: Palette },
  { id: 'edit-profile', label: 'Profile',      icon: UserCircle },
]

function getInitials(name) {
  if (!name) return 'U'
  return name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
}

export default function DashboardSidebar({
  activePage,
  onSelect,
  collapsed,
  onToggleCollapse,
  profile,
  onSignOut,
}) {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  return (
    <aside
      className={`${collapsed ? 'w-16' : 'w-60'} flex flex-col shrink-0 transition-all duration-300`}
      style={{
        background: C.sidebarBg,
        borderRight: `1px solid ${C.hairline}`,
        fontFamily: SANS,
        color: C.ink,
      }}
    >
      <div className="flex flex-col h-full">
        {/* Logo + toggle */}
        <div
          className={`px-4 pt-5 pb-4 shrink-0 flex items-center ${
            collapsed ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          {!collapsed && <BrandMark size="md" />}

          <button
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="shrink-0 p-1.5 rounded-md transition-colors"
            style={{ color: C.sub }}
            onMouseOver={(e) => { e.currentTarget.style.background = 'var(--db-hover-bg)'; e.currentTarget.style.color = C.ink }}
            onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = C.sub }}
          >
            {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 overflow-y-auto pt-2">
          {SIDEBAR_NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activePage === item.id
            return (
              <button
                key={item.id}
                onClick={() => onSelect(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all mb-0.5 ${
                  collapsed ? 'justify-center' : ''
                }`}
                style={{
                  background: isActive ? 'var(--db-active-bg)' : 'transparent',
                  color: isActive ? C.ink : C.sub,
                  fontSize: 14,
                  fontWeight: isActive ? 600 : 500,
                  letterSpacing: '-0.005em',
                }}
                onMouseOver={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'var(--db-hover-bg)'
                    e.currentTarget.style.color = C.ink
                  }
                }}
                onMouseOut={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.color = C.sub
                  }
                }}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={isActive ? 2 : 1.7} />
                {!collapsed && <span>{item.label}</span>}
              </button>
            )
          })}
        </nav>

        {/* User card */}
        <div className="p-3 shrink-0" style={{ borderTop: `1px solid ${C.hairline}` }}>
          <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : ''}`}>
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{
                background: `linear-gradient(135deg, ${C.accent} 0%, ${C.accentHi} 100%)`,
                color: '#FFFFFF', fontSize: 12, fontWeight: 700,
              }}
            >
              {getInitials(profile?.display_name)}
            </div>
            {!collapsed && (
              <>
                <div className="flex-1 min-w-0">
                  <p className="truncate" style={{ color: C.ink, fontSize: 13, fontWeight: 600 }}>
                    {profile?.display_name || 'User'}
                  </p>
                  <p className="truncate" style={{ color: C.subDim, fontSize: 11 }}>
                    {profile?.username ? `@${profile.username}` : 'Pro plan'}
                  </p>
                </div>
                <button
                  onClick={toggleTheme}
                  className="p-1.5 rounded-md transition-colors"
                  style={{ color: C.sub }}
                  onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(127,127,127,0.10)'; e.currentTarget.style.color = C.ink }}
                  onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = C.sub }}
                  aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                  title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                >
                  {isDark
                    ? <Sun  className="w-3.5 h-3.5" strokeWidth={2} />
                    : <Moon className="w-3.5 h-3.5" strokeWidth={2} />}
                </button>
                <button
                  onClick={onSignOut}
                  className="p-1.5 rounded-md transition-colors"
                  style={{ color: C.sub }}
                  onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(127,127,127,0.10)'; e.currentTarget.style.color = C.ink }}
                  onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = C.sub }}
                  aria-label="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </aside>
  )
}
