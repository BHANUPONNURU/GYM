/**
 * Subscriptions – 100% live PostgreSQL subscription records, creation, renewal, and deletion
 */
import { useEffect, useMemo, useState } from 'react'
import { CreditCard, Plus, RefreshCw, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import { computeSubscriptionStatus } from '../components/MemberTable'
import { membersApi, subscriptionsApi } from '../services/api'
import { addMonths, toLocalISO } from '../utils/date'

const PLAN_PRESETS = ['GOLD_YEARLY', 'PREMIUM_MONTHLY', 'STANDARD_MONTHLY', 'BASIC_MONTHLY']

export default function Subscriptions() {
  const [subscriptions, setSubscriptions] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showCreate, setShowCreate] = useState(false)

  const today = toLocalISO()
  const defaultExpiry = addMonths(today, 12)

  const [newSub, setNewSub] = useState({
    memberId: '',
    planType: 'GOLD_YEARLY',
    startDate: today,
    expiryDate: defaultExpiry,
  })
  const [saving, setSaving] = useState(false)

  function fetchData() {
    setLoading(true)
    setError(null)
    Promise.all([subscriptionsApi.getAll(), membersApi.getAll()])
      .then(([subsRes, membersRes]) => {
        const subsList = Array.isArray(subsRes) ? subsRes : []
        const memList = Array.isArray(membersRes) ? membersRes : []
        setSubscriptions(subsList)
        setMembers(memList)
        if (memList.length && !newSub.memberId) {
          setNewSub((prev) => ({ ...prev, memberId: String(memList[0].memberId) }))
        }
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load subscriptions from database.')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchData()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const memberMap = useMemo(() => {
    const map = new Map()
    members.forEach((m) => map.set(m.memberId, m))
    return map
  }, [members])

  const stats = useMemo(() => {
    let active = 0
    let expiringSoon = 0
    let expired = 0
    subscriptions.forEach((s) => {
      const status = computeSubscriptionStatus(s.expiryDate)
      if (status === 'Active') active++
      else if (status === 'Expiring') { active++; expiringSoon++ }
      else expired++
    })
    return { total: subscriptions.length, active, expiringSoon, expired }
  }, [subscriptions])

  async function handleCreate(e) {
    e.preventDefault()
    if (!newSub.memberId) {
      setError('Please select a member.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await subscriptionsApi.create({
        memberId: Number(newSub.memberId),
        planType: newSub.planType.trim(),
        startDate: newSub.startDate,
        expiryDate: newSub.expiryDate,
      })
      setShowCreate(false)
      fetchData()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create subscription.')
    } finally {
      setSaving(false)
    }
  }

  async function handleRenew(id) {
    setError(null)
    try {
      await subscriptionsApi.renew(id)
      fetchData()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to renew subscription.')
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Delete subscription #${id}?`)) return
    setError(null)
    try {
      await subscriptionsApi.delete(id)
      fetchData()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete subscription.')
    }
  }

  return (
    <>
      <PageHeader
        title="Subscriptions"
        description="Manage real member plans, renewals, and expiry dates from PostgreSQL."
        action={
          <button
            type="button"
            className="primary-button"
            onClick={() => setShowCreate((prev) => !prev)}
          >
            {showCreate ? <><X size={15} /> Close</> : <><Plus size={15} /> New subscription</>}
          </button>
        }
      />

      {error && <div className="error-banner" role="alert">{error}</div>}

      {showCreate && (
        <section className="panel" style={{ marginBottom: 24 }}>
          <div className="panel-heading"><h2>Assign Subscription Plan</h2></div>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="subMember">Member</label>
                <select
                  id="subMember"
                  value={newSub.memberId}
                  onChange={(e) => setNewSub((p) => ({ ...p, memberId: e.target.value }))}
                  required
                >
                  <option value="" disabled>Select member</option>
                  {members.map((m) => (
                    <option key={m.memberId} value={m.memberId}>
                      #{m.memberId} — {m.name} ({m.email})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="subPlan">Plan Type</label>
                <select
                  id="subPlan"
                  value={newSub.planType}
                  onChange={(e) => setNewSub((p) => ({ ...p, planType: e.target.value }))}
                >
                  {PLAN_PRESETS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="subStart">Start Date</label>
                <input
                  id="subStart"
                  type="date"
                  value={newSub.startDate}
                  onChange={(e) => setNewSub((p) => ({ ...p, startDate: e.target.value }))}
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="subExpiry">Expiry Date</label>
                <input
                  id="subExpiry"
                  type="date"
                  value={newSub.expiryDate}
                  onChange={(e) => setNewSub((p) => ({ ...p, expiryDate: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="form-actions">
              <button className="primary-button" type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Create subscription'}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="stats-grid">
        <StatCard label="Total subscriptions" value={stats.total} subtitle="All rows in DB" icon={CreditCard} />
        <StatCard label="Active plans" value={stats.active} subtitle="Valid beyond today" icon={CreditCard} />
        <StatCard label="Expiring within 30 days" value={stats.expiringSoon} subtitle="Requires renewal soon" icon={CreditCard} />
        <StatCard label="Expired plans" value={stats.expired} subtitle="Past expiry date" icon={CreditCard} />
      </div>

      <div className="panel">
        <div className="panel-heading">
          <h2>All subscriptions ({subscriptions.length})</h2>
          <Link to="/members">View members</Link>
        </div>
        {loading ? (
          <p style={{ padding: 24, color: '#64748b' }}>Loading subscriptions from database…</p>
        ) : !subscriptions.length ? (
          <p style={{ padding: 24, color: '#64748b' }}>No subscriptions found in database.</p>
        ) : (
          <div className="subscription-list">
            {subscriptions.map((item) => {
              const member = memberMap.get(item.memberId)
              const memberLabel = member ? `${member.name} (#${item.memberId})` : `Member #${item.memberId}`
              const status = computeSubscriptionStatus(item.expiryDate)
              return (
                <div className="subscription-item" key={item.subscriptionId}>
                  <div className="plan-icon"><CreditCard size={15} /></div>
                  <div>
                    <strong>{memberLabel}</strong>
                    <span>
                      Plan #{item.subscriptionId} · {item.planType} · {item.startDate} → {item.expiryDate}
                    </span>
                  </div>
                  <span className={`status ${status.toLowerCase()}`}>{status}</span>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => handleRenew(item.subscriptionId)}
                    title="Extend subscription"
                  >
                    <RefreshCw size={12} /> Renew
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => handleDelete(item.subscriptionId)}
                    style={{ color: '#ef4444' }}
                    title="Delete subscription"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}
