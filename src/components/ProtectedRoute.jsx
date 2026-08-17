import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

/**
 * Wrap any route that requires authentication. Redirects to /login if
 * there's no logged-in user (covers both explicit logout and an expired/
 * invalid token, since AuthContext calls logout() itself when
 * /auth/user/ fails). Waits for the initial auth check (`loading`) before
 * deciding, so a hard page refresh doesn't briefly flash a redirect while
 * the token is still being verified.
 *
 * @param {'tenant' | 'landlord'} [role] - if given, also requires the
 *   logged-in user's role to match; otherwise redirects to '/'.
 */
export default function ProtectedRoute({ children, role }) {
  const { user, loading, role: userRole } = useAuth()
  const location = useLocation()

  if (loading) return null

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (role && userRole !== role) {
    return <Navigate to="/" replace />
  }

  return children
}