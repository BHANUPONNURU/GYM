import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { isTokenExpired } from './jwt'

export default function ProtectedRoute({ roles, children }) {
  const { token, user } = useAuth()
  const location = useLocation()
  if (!token || isTokenExpired(token)) return <Navigate to="/login" replace state={{ from: location }} />
  const role = String(user?.role || user?.roles?.[0] || '').replace(/^ROLE_/, '')
  if (roles?.length && !roles.includes(role)) return <Navigate to="/dashboard" replace />
  return children || <Outlet />
}
