import { lazy } from 'react'
import { Navigate } from 'react-router-dom'
import AppShell from '../components/AppShell'
import ProtectedRoute from '../features/auth/ProtectedRoute'
import Login from '../features/auth/Login'
import Dashboard from '../features/dashboard/Dashboard'
import Members from '../features/members/Members'
import AddMember from '../features/members/AddMember'
import Subscriptions from '../features/subscriptions/Subscriptions'
import Attendance from '../features/attendance/Attendance'
import Profile from '../features/profile/Profile'
import Engagement from '../features/engagement/Engagement'

const Welcome = lazy(() => import('../pages/Welcome'))

export const routes = [
  { path: '/', element: <Welcome /> },
  { path: '/login', element: <Login /> },
  { path: '/register', element: <Login /> },
  { element: <ProtectedRoute />, children: [{ element: <AppShell />, children: [
    { index: true, element: <Navigate to="/dashboard" replace /> },
    { path: 'admin/dashboard', element: <ProtectedRoute roles={['ADMIN']}><Dashboard /></ProtectedRoute> },
    { path: 'manager/dashboard', element: <ProtectedRoute roles={['MANAGER']}><Dashboard /></ProtectedRoute> },
    { path: 'user/dashboard', element: <ProtectedRoute roles={['USER']}><Dashboard /></ProtectedRoute> },
    { path: 'dashboard', element: <Dashboard /> }, { path: 'members', element: <Members /> },
    { path: 'engagement', element: <ProtectedRoute roles={['ADMIN', 'MANAGER']}><Engagement /></ProtectedRoute> },
    { path: 'members/add', element: <ProtectedRoute roles={['ADMIN', 'MANAGER']}><AddMember /></ProtectedRoute> },
    { path: 'members/:id/edit', element: <ProtectedRoute roles={['ADMIN', 'MANAGER']}><AddMember /></ProtectedRoute> },
    { path: 'subscriptions', element: <ProtectedRoute roles={['ADMIN', 'MANAGER']}><Subscriptions /></ProtectedRoute> },
    { path: 'attendance', element: <Attendance /> }, { path: 'profile', element: <Profile /> },
  ] }] },
  { path: '*', element: <Navigate to="/" replace /> },
]
