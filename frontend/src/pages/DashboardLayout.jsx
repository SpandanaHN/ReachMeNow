import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Outlet } from 'react-router'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { fetchProfile } from '../lib/profileApi'
import DashboardSidebar from '../components/DashboardSidebar'

// Theme-aware dashboard chrome — values come from CSS vars in
// index.css and flip the moment ThemeContext toggles data-theme="dark".
const C = {
  canvas:    'var(--db-canvas)',
  accent:    'var(--db-accent)',
  skyLight:  'var(--db-sky)',
}

const NAV_TO_PATH = {
  dashboard: '/dashboard',
  'find-leads': '/find-leads',
  leads: '/leads',
  templates: '/templates',
  'edit-profile': '/edit-profile',
}

function deriveActivePage(pathname) {
  if (pathname.startsWith('/find-leads')) return 'find-leads'
  if (pathname.startsWith('/leads')) return 'leads'
  if (pathname.startsWith('/templates')) return 'templates'
  if (pathname.startsWith('/edit-profile')) return 'edit-profile'
  return 'dashboard'
}

export default function DashboardLayout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    const loadProfile = async () => {
      if (!user) return
      let { data, error } = await fetchProfile(user.id)
      if (error && error.code === 'PGRST116') {
        const insert = await supabase
          .from('profiles')
          .insert({ id: user.id })
          .select()
          .single()
        if (insert.error) {
          console.error('Error creating profile:', insert.error)
        } else {
          data = insert.data
        }
      } else if (error) {
        console.error('Error fetching profile:', error)
      }

      if (data && data.onboarding_completed !== true) {
        navigate('/onboarding', { replace: true })
        return
      }

      setProfile(data)
      setLoading(false)
    }
    loadProfile()
  }, [user, navigate])

  const handleSidebarSelect = (itemId) => {
    const path = NAV_TO_PATH[itemId]
    if (path && path !== location.pathname) navigate(path)
  }

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: C.canvas }}
      >
        <span
          className="inline-block w-8 h-8 rounded-full animate-spin"
          style={{
            border: `2px solid rgba(0,119,182,0.18)`,
            borderTopColor: C.accent,
          }}
        />
      </div>
    )
  }

  return (
    <div
      className="h-screen flex overflow-hidden"
      style={{ background: C.canvas }}
    >
      <DashboardSidebar
        activePage={deriveActivePage(location.pathname)}
        onSelect={handleSidebarSelect}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        profile={profile}
        onSignOut={signOut}
      />

      {/* Right side canvas. The .dashboard-canvas class layers an
          ambient blue glow underneath in dark mode (light mode stays
          flat). The main scroll element sits above that pseudo-element. */}
      <div className="flex-1 dashboard-canvas overflow-hidden">
        <main className="relative z-10 h-full overflow-y-auto">
          <Outlet context={{ profile, setProfile }} />
        </main>
      </div>
    </div>
  )
}
