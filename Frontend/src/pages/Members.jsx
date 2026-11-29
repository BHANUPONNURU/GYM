/**
 * Members – live PostgreSQL data with subscription enrichment, search, filtering, and delete
 */
import { useEffect, useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import MemberTable, { computeSubscriptionStatus } from '../components/MemberTable'
import { membersApi, subscriptionsApi } from '../services/api'

export default function Members() {
  const [members, setMembers] = useState([])
  const [subscriptions, setSubscriptions] = useState([])
  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  function loadData() {
    setLoading(true)
    setError(null)
    Promise.all([membersApi.getAll(), subscriptionsApi.getAll()])
      .then(([membersRes, subsRes]) => {
        setMembers(Array.isArray(membersRes) ? membersRes : membersRes?.content ?? [])
        setSubscriptions(Array.isArray(subsRes) ? subsRes : subsRes?.content ?? [])
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load members from database.')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [])

  const enriched = useMemo(() => {
    const subByMember = new Map()
    subscriptions.forEach((s) => {
      const existing = subByMember.get(s.memberId)
      if (!existing || (s.expiryDate && s.expiryDate > (existing.expiryDate || ''))) {
        subByMember.set(s.memberId, s)
      }
    })
    return members.map((m) => {
      const sub = subByMember.get(m.memberId)
      return {
        ...m,
        planType: sub?.planType ?? 'No Plan',
        startDate: sub?.startDate ?? '—',
        status: sub ? computeSubscriptionStatus(sub.expiryDate) : 'Inactive',
      }
    })
  }, [members, subscriptions])

  const planOptions = useMemo(() => {
    const set = new Set()
    enriched.forEach((m) => {
      if (m.planType) set.add(m.planType)
    })
    return Array.from(set)
  }, [enriched])

  const filtered = enriched.filter((m) => {
    const q = search.toLowerCase()
    const matchSearch =
      !q ||
      (m.name || '').toLowerCase().includes(q) ||
      (m.email || '').toLowerCase().includes(q) ||
      (m.contact || '').toLowerCase().includes(q) ||
      String(m.memberId).includes(q)
    const matchPlan = planFilter === 'all' || m.planType.toLowerCase() === planFilter.toLowerCase()
    const matchStatus = statusFilter === 'all' || m.status.toLowerCase() === statusFilter.toLowerCase()
    return matchSearch && matchPlan && matchStatus
  })

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete member "${name}" (#${id}) from PostgreSQL?`)) return
    setError(null)
    try {
      await membersApi.delete(id)
      loadData()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete member.')
    }
  }

  return (
    <>
      <PageHeader
        title="Members"
        description="Manage PulseFit members stored in PostgreSQL."
        action={<Link className="primary-button" to="/members/add"><Plus size={15} />Add member</Link>}
      />
      {error && <div className="error-banner" role="alert">{error}</div>}
      <div className="panel">
        <div className="toolbar">
          <div className="search-box">
            <Search size={15} />
            <input
              placeholder="Search by name, email, contact, or ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="select" value={planFilter} onChange={(e) => setPlanFilter(e.target.value)}>
            <option value="all">All plans</option>
            {planOptions.map((plan) => (
              <option key={plan} value={plan}>{plan}</option>
            ))}
          </select>
          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="Active">Active</option>
            <option value="Expiring">Expiring</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        {loading
          ? <p style={{ padding: '24px', color: '#64748b' }}>Loading members from database…</p>
          : <MemberTable rows={filtered} onDelete={handleDelete} />
        }
      </div>
    </>
  )
}
