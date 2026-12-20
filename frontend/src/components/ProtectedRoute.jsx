import { Navigate } from 'react-router'
import { useAuth } from '../contexts/AuthContext'

/**
 * Route guard for authenticated pages.
 *
 * Three states, three renders:
 *   1. `loading` (Supabase still resolving the session)  → spinner.
 *      Children are NOT mounted, so any useEffect / fetch in them
 *      cannot fire against a stale or absent user.
 *   2. `!user` (session resolved, nobody logged in)      → redirect.
 *   3. authenticated                                     → children.
 *
 * Children that fetch user-scoped data should still gate their own
 * effects on a stable `user.id` (not just `!loading`), so that when
 * the user signs out in another tab, in-flight fetches abort cleanly
 * and the next render doesn't leak stale data.
 */
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-terracotta"></div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return children
}
