/**
 * ProtectedRoute – redirects to /login when no JWT token is in storage.
 * Wrap any <Route> that requires authentication with this component.
 */
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute() {
  const { token } = useAuth()
  return token ? <Outlet /> : <Navigate to="/login" replace />
}
