import { useEffect, useMemo, useState } from 'react'
import { Activity, AlertTriangle, CalendarClock, RefreshCw, TrendingDown, Users } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import { attendanceApi, membersApi, subscriptionsApi } from '../../services/api'
import { toLocalISO } from '../../utils/date'
import { PLANS } from '../subscriptions/plans'
import { classifyEngagement, getExpiryStatus } from './analytics'
import './Engagement.css'

const DAY = 24 * 60 * 60 * 1000

function asList(value) {
  return Array.isArray(value) ? value : value?.content ?? []
}

function dayStamp(value) {
  if (!value) return null
  const text = String(value).slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null
}

function dayDifference(date, today = toLocalISO()) {
  if (!date) return null
  const from = new Date(`${date}T00:00:00`)
  const to = new Date(`${today}T00:00:00`)
  return Math.max(0, Math.floor((to - from) / DAY))
}

function addDays(date, amount) {
  const next = new Date(`${date}T00:00:00`)
  next.setDate(next.getDate() + amount)
  return toLocalISO(next)
}

function formatDate(date) {
  if (!date) return 'No Attendance History'
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(`${date}T00:00:00`))
}

function currentSubscription(memberId, subscriptions) {
  return subscriptions
    .filter((subscription) => subscription.memberId === memberId)
    .sort((a, b) => String(b.expiryDate || '').localeCompare(String(a.expiryDate || '')))[0] || null
}

function membershipStatus(subscription, today) {
  if (!subscription?.expiryDate) return 'No Membership'
  return subscription.expiryDate < today ? 'Expired' : 'Active'
}

function BarChart({ data, color = 'primary' }) {
  const max = Math.max(...data.map((item) => item.value), 1)
  return (
    <div className="engagement-bars" aria-label="Attendance chart">
      {data.map((item) => (
        <div className="engagement-bar-group" key={item.label} title={`${item.label}: ${item.value} visits`}>
          <strong>{item.value || ''}</strong>
          <div className={`engagement-bar ${color}`}><span style={{ height: `${(item.value / max) * 100}%` }} /></div>
          <small>{item.label}</small>
        </div>
      ))}
    </div>
  )
}

export default function Engagement() {
  const [members, setMembers] = useState([])
  const [attendance, setAttendance] = useState([])
  const [subscriptions, setSubscriptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [inactiveDays, setInactiveDays] = useState(7)
  const [activeOnly, setActiveOnly] = useState(true)
  const [expiryFilter, setExpiryFilter] = useState('all')
  const [renewalMemberId, setRenewalMemberId] = useState('')
  const [renewalPlan, setRenewalPlan] = useState(PLANS[0].id)
  const [renewing, setRenewing] = useState(false)
  const [renewalMessage, setRenewalMessage] = useState(null)

  function loadData() {
    setLoading(true)
    setError(null)
    Promise.all([membersApi.getAll(), attendanceApi.getAll(), subscriptionsApi.getAll()])
      .then(([memberData, attendanceData, subscriptionData]) => {
        setMembers(asList(memberData))
        setAttendance(asList(attendanceData))
        setSubscriptions(asList(subscriptionData))
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load engagement data from the database.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadData() }, [])

  const today = toLocalISO()
  const memberMap = useMemo(() => new Map(members.map((member) => [member.memberId, member])), [members])
  const attendanceByMember = useMemo(() => {
    const map = new Map()
    attendance.forEach((record) => {
      if (!map.has(record.memberId)) map.set(record.memberId, [])
      map.get(record.memberId).push(record)
    })
    return map
  }, [attendance])

  const memberRows = useMemo(() => members.map((member) => {
    const records = attendanceByMember.get(member.memberId) || []
    const lastVisit = records.map((record) => dayStamp(record.checkInTime)).filter(Boolean).sort().at(-1) || null
    const visits7 = records.filter((record) => {
      const date = dayStamp(record.checkInTime)
      return date && date >= addDays(today, -6) && date <= today
    }).length
    const visits30 = records.filter((record) => {
      const date = dayStamp(record.checkInTime)
      return date && date >= addDays(today, -29) && date <= today
    }).length
    const subscription = currentSubscription(member.memberId, subscriptions)
    const daysSince = dayDifference(lastVisit, today)
    const engagementStatus = classifyEngagement(daysSince, visits30)
    return {
      ...member, lastVisit, daysSince, visits7, visits30, subscription,
      membershipStatus: membershipStatus(subscription, today), engagementStatus,
    }
  }), [attendanceByMember, members, subscriptions, today])

  const inactiveRows = useMemo(() => memberRows.filter((row) => (
    row.daysSince !== null && row.daysSince >= inactiveDays && (!activeOnly || row.membershipStatus === 'Active')
  )).sort((a, b) => b.daysSince - a.daysSince), [activeOnly, inactiveDays, memberRows])

  const expiryRows = useMemo(() => subscriptions.map((subscription) => {
    const exactDays = subscription.expiryDate ? Math.round((new Date(`${subscription.expiryDate}T00:00:00`) - new Date(`${today}T00:00:00`)) / DAY) : null
    const status = getExpiryStatus(exactDays)
    return { ...subscription, member: memberMap.get(subscription.memberId), remainingDays: exactDays, status }
  }).filter((row) => {
    if (expiryFilter === '7') return row.remainingDays >= 0 && row.remainingDays <= 7
    if (expiryFilter === '15') return row.remainingDays >= 0 && row.remainingDays <= 15
    if (expiryFilter === 'expired') return row.remainingDays < 0
    if (expiryFilter === 'active') return row.remainingDays > 15
    return true
  }).sort((a, b) => (a.remainingDays ?? 99999) - (b.remainingDays ?? 99999)), [expiryFilter, memberMap, subscriptions, today])

  const charts = useMemo(() => {
    const count = (start, end) => attendance.filter((record) => {
      const date = dayStamp(record.checkInTime)
      return date && date >= start && date <= end
    }).length
    const daily = Array.from({ length: 7 }, (_, index) => {
      const date = addDays(today, index - 6)
      return { label: new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(new Date(`${date}T00:00:00`)), value: count(date, date) }
    })
    const weekly = Array.from({ length: 8 }, (_, index) => {
      const end = addDays(today, -index * 7)
      const start = addDays(end, -6)
      return { label: index === 0 ? 'Now' : `-${index}w`, value: count(start, end) }
    }).reverse()
    const monthly = Array.from({ length: 6 }, (_, index) => {
      const endDate = new Date(`${today}T00:00:00`)
      endDate.setMonth(endDate.getMonth() - index + 1, 0)
      const startDate = new Date(`${today}T00:00:00`)
      startDate.setMonth(startDate.getMonth() - index, 1)
      const start = toLocalISO(startDate)
      const end = index === 0 ? today : toLocalISO(endDate)
      return { label: new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(startDate), value: count(start, end) }
    }).reverse()
    return { daily, weekly, monthly }
  }, [attendance, today])

  const renewalOptions = memberRows.filter((row) => row.subscription)
  const selectedRenewal = renewalOptions.find((row) => String(row.memberId) === String(renewalMemberId)) || renewalOptions[0]
  const selectedPlan = PLANS.find((plan) => plan.id === renewalPlan) || PLANS[0]

  function selectRenewalMember(value) {
    setRenewalMemberId(value)
    const row = renewalOptions.find((item) => String(item.memberId) === String(value))
    const matchingPlan = PLANS.find((plan) => plan.id === row?.subscription?.planType)
    setRenewalPlan(matchingPlan?.id || PLANS[0].id)
  }

  async function handleRenewal(event) {
    event.preventDefault()
    if (!selectedRenewal?.subscription?.subscriptionId) return
    if (!window.confirm(`Renew ${selectedRenewal.name}'s membership with the ${selectedPlan.name} plan?`)) return
    setRenewing(true)
    setRenewalMessage(null)
    try {
      const updated = await subscriptionsApi.renew(selectedRenewal.subscription.subscriptionId, { planType: selectedPlan.id })
      setRenewalMessage({ type: 'success', text: `Renewal confirmed. New expiry date: ${updated.expiryDate}.` })
      loadData()
    } catch (err) {
      setRenewalMessage({ type: 'error', text: err.response?.data?.message || 'Renewal failed. No changes were saved.' })
    } finally {
      setRenewing(false)
    }
  }

  const activeMembers = memberRows.filter((row) => row.membershipStatus === 'Active').length
  const noHistory = memberRows.filter((row) => row.engagementStatus === 'No Attendance History').length
  const expiringSoon = subscriptions.filter((subscription) => {
    const days = subscription.expiryDate ? Math.round((new Date(`${subscription.expiryDate}T00:00:00`) - new Date(`${today}T00:00:00`)) / DAY) : -1
    return days >= 0 && days <= 15
  }).length

  return (
    <>
      <PageHeader title="Smart engagement" description="Use real attendance and membership records to identify at-risk members and renewals." action={<button className="secondary-button" onClick={loadData} disabled={loading}><RefreshCw size={14} /> Refresh</button>} />
      {error && <div className="error-banner" role="alert">{error}</div>}
      <div className="stats-grid">
        <StatCard label="Active memberships" value={activeMembers} subtitle={`${members.length} total members`} icon={Users} />
        <StatCard label="Inactive members" value={inactiveRows.length} subtitle={`Threshold: ${inactiveDays} days`} icon={TrendingDown} />
        <StatCard label="Renewals in 15 days" value={expiringSoon} subtitle="Based on expiry dates" icon={CalendarClock} />
        <StatCard label="No attendance history" value={noHistory} subtitle="Needs first-visit outreach" icon={AlertTriangle} />
      </div>

      <section className="panel engagement-chart-panel">
        <div className="panel-heading"><h2>Attendance analysis</h2><span className="engagement-muted">{attendance.length} real check-in records</span></div>
        <div className="engagement-chart-grid">
          <div className="engagement-chart"><h3>Daily visits</h3><BarChart data={charts.daily} /></div>
          <div className="engagement-chart"><h3>Weekly visits</h3><BarChart data={charts.weekly} color="teal" /></div>
          <div className="engagement-chart"><h3>Monthly visits</h3><BarChart data={charts.monthly} color="orange" /></div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading"><div><h2>Inactive member detection</h2><span className="engagement-muted">Members with no visit for the selected threshold</span></div><div className="engagement-toolbar"><select className="select" value={inactiveDays} onChange={(event) => setInactiveDays(Number(event.target.value))}><option value="7">Inactive for 7+ days</option><option value="14">Inactive for 14+ days</option><option value="30">Inactive for 30+ days</option></select><label className="engagement-check"><input type="checkbox" checked={activeOnly} onChange={(event) => setActiveOnly(event.target.checked)} /> Active memberships only</label></div></div>
        <div className="table-wrap"><table className="data-table engagement-table"><thead><tr><th>Member</th><th>Contact</th><th>Last visit</th><th>Days since visit</th><th>Visits (30d)</th><th>Membership</th><th>Status</th></tr></thead><tbody>{inactiveRows.map((row) => <tr key={row.memberId}><td><strong>#{row.memberId} · {row.name}</strong></td><td>{row.email || row.contact || '—'}</td><td>{formatDate(row.lastVisit)}</td><td>{row.daysSince} days</td><td>{row.visits30}</td><td><span className={`status ${row.membershipStatus === 'Active' ? 'active' : 'inactive'}`}>{row.membershipStatus}</span></td><td><span className="status inactive">{row.engagementStatus}</span></td></tr>)}</tbody></table></div>{!inactiveRows.length && <p className="engagement-empty">No inactive members match the selected filter.</p>}
      </section>

      <section className="panel">
        <div className="panel-heading"><div><h2>Membership expiry alerts</h2><span className="engagement-muted">Actual subscription expiry dates from PostgreSQL</span></div><select className="select" value={expiryFilter} onChange={(event) => setExpiryFilter(event.target.value)}><option value="all">All memberships</option><option value="7">Expiring in 7 days</option><option value="15">Expiring in 15 days</option><option value="expired">Expired memberships</option><option value="active">Active memberships</option></select></div>
        <div className="table-wrap"><table className="data-table engagement-table"><thead><tr><th>Member</th><th>Plan</th><th>Start date</th><th>Expiry date</th><th>Remaining days</th><th>Status</th></tr></thead><tbody>{expiryRows.map((row) => <tr key={row.subscriptionId}><td><strong>#{row.memberId} · {row.member?.name || 'Unknown member'}</strong><div className="engagement-muted">{row.member?.email || row.member?.contact || '—'}</div></td><td>{row.planType}</td><td>{row.startDate}</td><td>{row.expiryDate}</td><td>{row.remainingDays < 0 ? `${Math.abs(row.remainingDays)} days overdue` : `${row.remainingDays} days`}</td><td><span className={`status ${row.remainingDays < 0 ? 'inactive' : row.remainingDays <= 15 ? 'expiring' : 'active'}`}>{row.status}</span></td></tr>)}</tbody></table></div>{!expiryRows.length && <p className="engagement-empty">No memberships match the selected filter.</p>}
      </section>

      <section className="panel">
        <div className="panel-heading"><div><h2>Member attendance summary</h2><span className="engagement-muted">Visit frequency, latest visit, and engagement status</span></div></div>
        <div className="table-wrap"><table className="data-table engagement-table"><thead><tr><th>Member</th><th>Visits (7d)</th><th>Visits (30d)</th><th>Last visit</th><th>Days since visit</th><th>Status</th></tr></thead><tbody>{memberRows.map((row) => <tr key={row.memberId}><td><strong>#{row.memberId} · {row.name}</strong></td><td>{row.visits7}</td><td>{row.visits30}</td><td>{formatDate(row.lastVisit)}</td><td>{row.daysSince === null ? '—' : `${row.daysSince} days`}</td><td><span className={`status ${row.engagementStatus === 'Active' ? 'active' : row.engagementStatus === 'Low Engagement' ? 'expiring' : 'inactive'}`}>{row.engagementStatus}</span></td></tr>)}</tbody></table></div>
      </section>

      <section className="panel renewal-panel">
        <div className="panel-heading"><div><h2>Membership renewal management</h2><span className="engagement-muted">Renew the selected member's existing subscription; no duplicate subscription is created.</span></div></div>
        <form className="engagement-renewal-form" onSubmit={handleRenewal}>
          <div className="form-field"><label htmlFor="renewal-member">Member</label><select id="renewal-member" value={selectedRenewal?.memberId || ''} onChange={(event) => selectRenewalMember(event.target.value)} required><option value="" disabled>Select member</option>{renewalOptions.map((row) => <option key={row.memberId} value={row.memberId}>#{row.memberId} — {row.name} · expires {row.subscription.expiryDate}</option>)}</select></div>
          <div className="renewal-current"><span>Current subscription</span><strong>{selectedRenewal?.subscription?.planType || '—'}</strong><small>{selectedRenewal?.subscription ? `Expires ${selectedRenewal.subscription.expiryDate}` : 'Select a member with a subscription'}</small></div>
          <div className="form-field"><label htmlFor="renewal-plan">Renewal plan</label><select id="renewal-plan" value={renewalPlan} onChange={(event) => setRenewalPlan(event.target.value)} required>{PLANS.map((plan) => <option key={plan.id} value={plan.id}>{plan.name} · {plan.duration} · ₹{plan.price.toLocaleString('en-IN')}</option>)}</select></div>
          <div className="renewal-plan-detail"><Activity size={16} /><span>{selectedPlan.duration} extension</span><strong>₹{selectedPlan.price.toLocaleString('en-IN')}</strong></div>
          <button className="primary-button" type="submit" disabled={renewing || !selectedRenewal}>{renewing ? 'Renewing…' : 'Confirm renewal'}</button>
        </form>
        {renewalMessage && <div className={renewalMessage.type === 'success' ? 'success-banner' : 'error-banner'} role="status">{renewalMessage.text}</div>}
      </section>
    </>
  )
}
