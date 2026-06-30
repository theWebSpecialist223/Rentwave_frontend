import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem('rentwave_token'))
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
      api.defaults.headers.common.Authorization = `Bearer ${token}`
      fetchCurrentUser()
    } else {
      setLoading(false)
    }
  }, [token])

  const login = async ({ username, password }) => {
    const response = await api.post('/auth/token/', { username, password })
    const accessToken = response.data.access
    localStorage.setItem('rentwave_token', accessToken)
    api.defaults.headers.common.Authorization = `Bearer ${accessToken}`
    setToken(accessToken)
    await fetchCurrentUser()
    return response
  }

  const signup = async ({ username, email, password, password2, account_type = 'tenant' }) => {
    const response = await api.post('/auth/signup/', { username, email, password, password2, account_type })
    const accessToken = response.data.access
    localStorage.setItem('rentwave_token', accessToken)
    api.defaults.headers.common.Authorization = `Bearer ${accessToken}`
    setToken(accessToken)
    await fetchCurrentUser()
    return response
  }

  const logout = () => {
    localStorage.removeItem('rentwave_token')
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
