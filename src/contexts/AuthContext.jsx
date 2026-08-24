import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api, { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // Set synchronously here (not in a useEffect) so the Authorization header
  // is attached before any child component's own mount-time API calls can
  // possibly fire — otherwise, on a hard page refresh, a child's effect can
  // run before AuthProvider's effect does (React fires effects child-first),
  // sending that first request out with no auth header at all.
  const [token, setToken] = useState(() => {
    const stored = localStorage.getItem(ACCESS_TOKEN_KEY)
    if (stored) {
      api.defaults.headers.common.Authorization = `Bearer ${stored}`
    }
    return stored
  })
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState('tenant')

  const fetchCurrentUser = async () => {
    try {
      const response = await api.get('/auth/user/')
      const accountRole = response.data?.account_type || 'tenant'
      setUser(response.data)
      setRole(accountRole)
    } catch (error) {
      logout()
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (token) {
      fetchCurrentUser()
    } else {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  // api.js can't reach React context/router directly (it's outside the
  // component tree), so it communicates via these two events instead:
  // - 'auth:unauthorized' fires when a refresh attempt fails (or there's no
  //   refresh token to try) — the session is genuinely over.
  // - 'auth:token-refreshed' fires when a 401 was silently recovered from —
  //   keeps this context's `token` state in sync so re-renders (e.g. a
  //   ProtectedRoute check) see the truth instead of a stale value.
  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null)
      setUser(null)
      setRole('tenant')
      setLoading(false)
    }
    const handleTokenRefreshed = (event) => {
      setToken(event.detail.access)
    }

    window.addEventListener('auth:unauthorized', handleUnauthorized)
    window.addEventListener('auth:token-refreshed', handleTokenRefreshed)
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized)
      window.removeEventListener('auth:token-refreshed', handleTokenRefreshed)
    }
  }, [])

  const login = async ({ username, password }) => {
    const response = await api.post('/auth/token/', { username, password })
    const accessToken = response.data.access
    const refreshToken = response.data.refresh

    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
    api.defaults.headers.common.Authorization = `Bearer ${accessToken}`
    setToken(accessToken)
    await fetchCurrentUser()
    return response
  }

  const signup = async ({ username, email, password, password2, account_type = 'tenant' }) => {
    const response = await api.post('/auth/signup/', { username, email, password, password2, account_type })
    const accessToken = response.data.access
    const refreshToken = response.data.refresh

    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
    api.defaults.headers.common.Authorization = `Bearer ${accessToken}`
    setToken(accessToken)
    await fetchCurrentUser()
    return response
  }

  const logout = () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    delete api.defaults.headers.common.Authorization
    setToken(null)
    setUser(null)
    setRole('tenant')
    setLoading(false)
  }

  const value = useMemo(() => ({ user, token, login, signup, logout, loading, role }), [user, token, loading, role])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}