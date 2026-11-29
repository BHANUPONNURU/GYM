/**
 * AuthContext – provides { user, token, login, logout, loading }
 * Persists JWT + user object in localStorage so the session survives page reloads.
 */
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authApi } from '../services/api'
import { isTokenExpired } from '../features/auth/jwt'

const AuthContext = createContext(null)

function readStored(key) {
  return localStorage.getItem(key) ?? sessionStorage.getItem(key)
}

function clearStored() {
  localStorage.removeItem('pulsefit_token')
  localStorage.removeItem('pulsefit_user')
  sessionStorage.removeItem('pulsefit_token')
  sessionStorage.removeItem('pulsefit_user')
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = readStored('pulsefit_user')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })
  const [token, setToken] = useState(() => {
    const stored = readStored('pulsefit_token')
    if (isTokenExpired(stored)) {
      clearStored()
      return null
    }
    return stored
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // On mount verify the stored token is still valid against auth-service
  useEffect(() => {
    if (!token) return
    authApi.me()
      .then((profile) => {
        setUser(profile)
        const storage = localStorage.getItem('pulsefit_token') ? localStorage : sessionStorage
        storage.setItem('pulsefit_user', JSON.stringify(profile))
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem('pulsefit_token')
          localStorage.removeItem('pulsefit_user')
          setToken(null)
          setUser(null)
        }
      })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback(async (email, password) => {
    setLoading(true)
    setError(null)
    try {
      const { token: jwt, user: profile } = await authApi.login(email, password)
      localStorage.setItem('pulsefit_token', jwt)
      localStorage.setItem('pulsefit_user', JSON.stringify(profile))
      setToken(jwt)
      setUser(profile)
      return profile
    } catch (err) {
      if (!err.response && err.request) {
        setError('Backend is unavailable. Start the PulseFit services from the project root, then try again.')
      } else {
        setError(err.response?.data?.message ?? 'Login failed. Check your credentials.')
      }
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    clearStored()
    setToken(null)
    setUser(null)
  }, [])

  useEffect(() => {
    const handleAuthLogout = () => logout()
    window.addEventListener('auth:logout', handleAuthLogout)
    return () => window.removeEventListener('auth:logout', handleAuthLogout)
  }, [logout])

  return (
    <AuthContext.Provider value={{ user, token, loading, error, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
