/**
 * Sidebar – uses AuthContext so "Sign out" in sidebar works via logout()
 */
import { Activity, CalendarCheck, CircleHelp, CreditCard, Dumbbell, LayoutDashboard, LogOut, Settings, UserRound, Users, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useApp } from '../context/useApp'
import { useAuth } from '../context/AuthContext'

const links = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Members', to: '/members', icon: Users },
  { label: 'Subscriptions', to: '/subscriptions', icon: CreditCard },
  { label: 'Attendance', to: '/attendance', icon: CalendarCheck },
  { label: 'Smart engagement', to: '/engagement', icon: Activity, roles: ['ADMIN', 'MANAGER'] },
]

export default function Sidebar() {
  const { sidebarOpen, setSidebarOpen } = useApp()
  const { user, logout } = useAuth()
  const role = String(user?.role || user?.roles?.[0] || '').replace(/^ROLE_/, '')

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'PF'

  return (
    <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
      <div className="brand">
        <div className="brand-mark"><Dumbbell size={19} /></div>
        <div className="brand-name">PULSE<span>FIT</span></div>
        <button className="mobile-menu" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
          <X size={20} />
        </button>
      </div>
      <div className="nav-section">Main menu</div>
      <nav className="nav-list">
        {links.filter(({ to, roles }) => (!roles || roles.includes(role)) && (to !== '/subscriptions' || ['ADMIN', 'MANAGER'].includes(role))).map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <Icon size={17} />{label}
          </NavLink>
        ))}
      </nav>
      <div className="nav-section" style={{ marginTop: 32 }}>Account</div>
      <nav className="nav-list">
        <NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <UserRound size={17} />Profile
        </NavLink>
        <a className="nav-link" href="#settings"><Settings size={17} />Settings</a>
      </nav>
      <div className="sidebar-bottom">
        <div className="help-card">
          <CircleHelp className="help-icon" size={18} />
          <strong>Need some help?</strong>
          <p>Our support team is ready to help you.</p>
        </div>
        <div className="sidebar-user">
          <div className="avatar">{initials}</div>
          <div>
            <strong>{user?.name || user?.username || 'Operator'}</strong>
            <span>{user?.role || 'Administrator'}</span>
          </div>
          <button
            onClick={logout}
            style={{ background: 'none', border: 'none', marginLeft: 'auto', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
            title="Sign out"
          >
            <LogOut size={15} style={{ color: '#7281a0' }} />
          </button>
        </div>
      </div>
    </aside>
  )
}
