/**
 * Dashboard – 100% live PostgreSQL database data across all microservices
 */
import { useEffect, useMemo, useState } from 'react'
import { Activity, CalendarCheck, CreditCard, Plus, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import MemberTable, { computeSubscriptionStatus } from '../components/MemberTable'
import { membersApi, subscriptionsApi, attendanceApi } from '../services/api'
import { toLocalISO } from '../utils/date'

const PROGRESS_COLORS = ['', 'green', 'orange']

export default function Dashboard() {
  const [members, setMembers] = useState([])
  const [subscriptions, setSubscriptions] = useState([])
  const [attendanceLogs, setAttendanceLogs] = useState([])
  const [attendanceSummary, setAttendanceSummary] = useState([])
  const [chartPeriod, setChartPeriod] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    Promise.all([
      membersApi.getAll(),
      subscriptionsApi.getAll(),
      attendanceApi.getAll(),
      attendanceApi.getSummary({ period: chartPeriod }),
    ])
      .then(([membersRes, subsRes, attLogsRes, attSumRes]) => {
        if (!active) return
        setMembers(Array.isArray(membersRes) ? membersRes : membersRes?.content ?? [])
        setSubscriptions(Array.isArray(subsRes) ? subsRes : subsRes?.content ?? [])
        setAttendanceLogs(Array.isArray(attLogsRes) ? attLogsRes : [])
        setAttendanceSummary(Array.isArray(attSumRes) ? attSumRes : [])
      })
      .catch((err) => {
        if (!active) return
        setError(
          err.response?.data?.message
          || err.message
          || 'Unable to load dashboard data from backend services.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [chartPeriod, retryKey])

  const todayStr = toLocalISO()

  const memberMap = useMemo(() => {
    const map = new Map()
    members.forEach((m) => map.set(m.memberId, m))
    return map
  }, [members])

  const latestSubByMember = useMemo(() => {
    const map = new Map()
    subscriptions.forEach((s) => {
      const existing = map.get(s.memberId)
      if (!existing || (s.expiryDate && s.expiryDate > (existing.expiryDate || ''))) {
        map.set(s.memberId, s)
      }
    })
    return map
  }, [subscriptions])

  const enrichedMembers = useMemo(() => (
    members.map((m) => {
      const sub = latestSubByMember.get(m.memberId)
      return {
        ...m,
        planType: sub?.planType ?? 'No Plan',
        startDate: sub?.startDate ?? '—',
        status: sub ? computeSubscriptionStatus(sub.expiryDate) : 'Inactive',
      }
    })
  ), [members, latestSubByMember])

  const activeSubscriptions = useMemo(
    () => subscriptions.filter((s) => s.expiryDate && s.expiryDate >= todayStr),
    [subscriptions, todayStr],
  )

  const todayVisitsCount = useMemo(
    () => attendanceLogs.filter((a) => a.checkInTime && a.checkInTime.startsWith(todayStr)).length,
    [attendanceLogs, todayStr],
  )

  const planDistribution = useMemo(() => {
    if (!subscriptions.length) return []
    const counts = new Map()
    subscriptions.forEach((s) => {
      const plan = s.planType || 'UNKNOWN'
      counts.set(plan, (counts.get(plan) ?? 0) + 1)
    })
    return Array.from(counts.entries())
      .map(([plan, count], idx) => ({
        plan,
        count,
        pct: Math.round((count * 100) / subscriptions.length),
        colorClass: PROGRESS_COLORS[idx % PROGRESS_COLORS.length],
      }))
      .sort((a, b) => b.count - a.count)
  }, [subscriptions])

  const upcomingSubscriptions = useMemo(() => (
    [...subscriptions]
      .sort((a, b) => (a.expiryDate || '').localeCompare(b.expiryDate || ''))
      .slice(0, 5)
  ), [subscriptions])

  const maxDayCount = useMemo(() => {
    const max = attendanceSummary.reduce((m, item) => Math.max(m, item.count ?? 0), 0)
    return max > 0 ? max : 4
  }, [attendanceSummary])

  const yLabels = useMemo(() => {
    const step = maxDayCount / 4
    return [4, 3, 2, 1, 0].map((i) => Math.round(i * step))
  }, [maxDayCount])

  return (
    <>
      <PageHeader
        title="Gym Operations Overview"
        description="Live metrics synced directly from your PostgreSQL microservices."
        action={<Link className="primary-button" to="/members/add"><Plus size={15} />Add new member</Link>}
      />

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setRetryKey((value) => value + 1)}
            style={{ marginLeft: 16, border: 0, background: 'transparent', color: 'inherit', fontWeight: 800, cursor: 'pointer' }}
          >
            Retry
          </button>
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          label="Total members"
          value={loading ? '—' : members.length.toLocaleString()}
          subtitle="Registered in member_db"
          icon={Users}
        />
        <StatCard
          label="Active subscriptions"
          value={loading ? '—' : activeSubscriptions.length.toLocaleString()}
          subtitle={`${subscriptions.length} total plans in DB`}
          icon={CreditCard}
        />
        <StatCard
          label="Today's check-ins"
          value={loading ? '—' : todayVisitsCount.toLocaleString()}
          subtitle={`Date: ${todayStr}`}
          icon={CalendarCheck}
        />
        <StatCard
          label="Total visits logged"
          value={loading ? '—' : attendanceLogs.length.toLocaleString()}
          subtitle="Recorded in attendance"
          icon={Activity}
        />
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <h2>Attendance overview</h2>
            <select
              className="select"
              style={{ padding: '5px 10px', fontSize: 12 }}
              value={chartPeriod}
              onChange={(e) => setChartPeriod(e.target.value)}
            >
              <option value="all">All DB records</option>
              <option value="week">Last 7 days</option>
              <option value="month">Last 30 days</option>
            </select>
          </div>
          <div className="chart-wrap">
            <div className="chart-labels">
              {yLabels.map((lbl, idx) => <span key={`y-${idx}`}>{lbl}</span>)}
            </div>
            <div className="chart">
              {attendanceSummary.map((item, index) => (
                <div
                  className="bar-group"
                  key={`bar-${item.day ?? index}-${index}`}
                  title={`${item.day}: ${item.count ?? 0} total (${item.amCount ?? 0} AM / ${item.pmCount ?? 0} PM)`}
                >
                  <div className="bar" style={{ height: `${item.second ?? 0}%` }} />
                  <div className="bar highlight" style={{ height: `${item.first ?? 0}%` }} />
                </div>
              ))}
              <div className="chart-days">
                {attendanceSummary.map((item, index) => (
                  <span key={`lbl-${item.day ?? index}-${index}`}>
                    {item.day} ({item.count ?? 0})
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h2>Subscription overview</h2>
            <Link to="/subscriptions">View all</Link>
          </div>
          {!planDistribution.length ? (
            <p style={{ color: '#64748b', fontSize: 13 }}>No subscriptions recorded in database yet.</p>
          ) : (
            planDistribution.map((item) => (
              <div className="progress-item" key={item.plan}>
                <div className="progress-label">
                  <span>{item.plan} ({item.count})</span>
                  <strong>{item.pct}%</strong>
                </div>
                <div className="progress-track">
                  <div className={`progress-value ${item.colorClass}`} style={{ width: `${item.pct}%` }} />
                </div>
              </div>
            ))
          )}
          <p style={{ color: '#64748b', fontSize: 12, marginTop: 24 }}>
            Active plans: <strong style={{ color: '#0f172a' }}>{activeSubscriptions.length}</strong> of {subscriptions.length} total
          </p>
        </section>
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <h2>Recent members</h2>
            <Link to="/members">View all members</Link>
          </div>
          <MemberTable rows={enrichedMembers.slice(0, 5)} />
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h2>Active & expiring subscriptions</h2>
            <Link to="/subscriptions">View all</Link>
          </div>
          {!upcomingSubscriptions.length ? (
            <p style={{ color: '#64748b', fontSize: 13 }}>No subscriptions found in database.</p>
          ) : (
            <div className="subscription-list">
              {upcomingSubscriptions.map((item) => {
                const member = memberMap.get(item.memberId)
                const memberName = member?.name ?? `Member #${item.memberId}`
                const status = computeSubscriptionStatus(item.expiryDate)
                return (
                  <div className="subscription-item" key={item.subscriptionId}>
                    <div className="plan-icon"><CreditCard size={15} /></div>
                    <div>
                      <strong>{memberName}</strong>
                      <span>{item.planType} · {item.startDate} → {item.expiryDate}</span>
                    </div>
                    <span className={`status ${status.toLowerCase()}`}>{status}</span>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </>
  )
}
