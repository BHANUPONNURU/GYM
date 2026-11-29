/**
 * Profile – wired strictly to authenticated user from auth-service
 */
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'

export default function Profile() {
  const { user, logout } = useAuth()

  const displayName = user?.name || user?.username || 'Operator'
  const email = user?.email || user?.username || '—'
  const role = user?.role || 'USER'
  const userId = user?.id ?? '—'
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <>
      <PageHeader title="Profile" description="Authenticated operator account details from auth_db." />
      <div className="profile-grid">
        <section className="panel profile-card">
          <div className="avatar profile-large-avatar">{initials}</div>
          <h2>{displayName}</h2>
          <p>{role}</p>
          <div className="metric-list">
            <div><span>User ID</span><strong>#{userId}</strong></div>
            <div><span>Role</span><strong>{role}</strong></div>
          </div>
          <button
            className="secondary-button"
            style={{ marginTop: 24, width: '100%', justifyContent: 'center' }}
            onClick={logout}
          >
            Sign out
          </button>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h2>Account information</h2>
          </div>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="profId">Account ID</label>
              <input id="profId" value={`#${userId}`} disabled />
            </div>
            <div className="form-field">
              <label htmlFor="profName">Username / Name</label>
              <input id="profName" value={displayName} disabled />
            </div>
            <div className="form-field">
              <label htmlFor="profEmail">Email / Identifier</label>
              <input id="profEmail" value={email} disabled />
            </div>
            <div className="form-field">
              <label htmlFor="profRole">Assigned Role</label>
              <input id="profRole" value={role} disabled />
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
