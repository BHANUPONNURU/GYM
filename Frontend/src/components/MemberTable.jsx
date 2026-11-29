import { Edit, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toLocalISO } from '../utils/date'

export function computeSubscriptionStatus(expiryDate) {
  if (!expiryDate) return 'Inactive'
  const today = toLocalISO()
  if (expiryDate < today) return 'Inactive'
  const exp = new Date(expiryDate)
  const in30 = new Date()
  in30.setDate(in30.getDate() + 30)
  if (exp <= in30) return 'Expiring'
  return 'Active'
}

export default function MemberTable({ rows = [], onDelete }) {
  if (!rows.length) {
    return (
      <div style={{ padding: '28px 16px', textAlign: 'center', color: '#64748b', fontSize: 13 }}>
        No members found in the database.
      </div>
    )
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Member</th>
            <th>Contact</th>
            <th>Plan</th>
            <th>Start date</th>
            <th>Status</th>
            {onDelete && <th style={{ textAlign: 'right' }}>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((member) => {
            const id = member.memberId ?? member.id
            const name = member.name || 'Unnamed'
            const initials = name.length >= 2 ? name.slice(0, 2).toUpperCase() : name.toUpperCase()
            const email = member.email || '—'
            const contact = member.contact || '—'
            const plan = member.planType || member.plan || 'No Plan'
            const joined = member.startDate || member.joined || '—'
            const status = member.status || 'Active'
            const statusClass = status.toLowerCase()

            return (
              <tr key={id}>
                <td style={{ color: '#64748b', fontWeight: 600 }}>#{id}</td>
                <td>
                  <div className="member-cell">
                    <div className="avatar">{initials}</div>
                    <div>
                      <strong>{name}</strong>
                      <div style={{ color: '#64748b', fontSize: 11, fontWeight: 400 }}>{email}</div>
                    </div>
                  </div>
                </td>
                <td>{contact}</td>
                <td>{plan}</td>
                <td>{joined}</td>
                <td>
                  <span className={`status ${statusClass}`}>{status}</span>
                </td>
                {onDelete && (
                  <td style={{ textAlign: 'right' }}>
                    <Link className="icon-button" to={`/members/${id}/edit`} title={`Edit ${name}`} aria-label={`Edit ${name}`} style={{ display: 'inline-grid', color: '#2563eb' }}>
                      <Edit size={15} />
                    </Link>
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => onDelete(id, name)}
                      title={`Delete ${name}`}
                      aria-label={`Delete ${name}`}
                      style={{ display: 'inline-grid', color: '#ef4444' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
