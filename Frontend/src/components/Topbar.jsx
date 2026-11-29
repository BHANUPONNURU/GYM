import { Bell, ChevronDown, Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useApp } from '../context/useApp'
import { useAuth } from '../context/AuthContext'

const titles = {
  '/dashboard': 'Dashboard',
  '/members': 'Members',
  '/members/add': 'Add Member',
  '/subscriptions': 'Subscriptions',
  '/attendance': 'Attendance',
  '/profile': 'Profile',
  '/engagement': 'Smart Engagement',
}

export default function Topbar() {
  const { setSidebarOpen } = useApp()
  const { user } = useAuth()
  const title = titles[useLocation().pathname] || 'Dashboard'

  const displayName = user?.name || user?.username || 'Operator'
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <header className="topbar">
      <button className="mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
        <Menu size={21} />
      </button>
      <div className="breadcrumb">
        PulseFit / <strong>{title}</strong>
      </div>
      <div className="top-actions">
        <button className="icon-button" aria-label="Notifications">
          <Bell size={18} />
          <i className="notification-dot" />
        </button>
        <div className="user-menu">
          <div className="avatar">{initials}</div>
          <span>{displayName}</span>
          <ChevronDown size={14} />
        </div>
      </div>
    </header>
  )
}

