/**
 * Attendance – 100% live PostgreSQL check-in / check-out logs & weekly summary
 */
import { useEffect, useMemo, useState } from 'react'
import { CalendarCheck, LogIn, LogOut, Trash2 } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import { attendanceApi, membersApi } from '../services/api'
import { toLocalISO } from '../utils/date'

function formatDateTime(dt) {
  if (!dt) return '—'
  return dt.replace('T', ' ').slice(0, 19)
}

export default function Attendance() {
  const [weekly, setWeekly] = useState([])
  const [logs, setLogs] = useState([])
  const [members, setMembers] = useState([])
  const [checkInId, setCheckInId] = useState('')
  const [message, setMessage] = useState(null)
  const [period, setPeriod] = useState('all')
  const [loading, setLoading] = useState(true)

  function fetchAll() {
    setLoading(true)
    Promise.all([
      attendanceApi.getSummary({ period }),
      attendanceApi.getAll(),
      membersApi.getAll(),
    ])
      .then(([summaryRes, logsRes, membersRes]) => {
        setWeekly(Array.isArray(summaryRes) ? summaryRes : [])
        setLogs(Array.isArray(logsRes) ? logsRes : [])
        const memList = Array.isArray(membersRes) ? membersRes : []
        setMembers(memList)
        if (memList.length && !checkInId) {
          setCheckInId(String(memList[0].memberId))
        }
      })
      .catch((err) => {
        setMessage({
          type: 'error',
          text: err.response?.data?.message || 'Failed to load attendance data from database.',
        })
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchAll()
  }, [period]) // eslint-disable-line react-hooks/exhaustive-deps

  const memberMap = useMemo(() => {
    const map = new Map()
    members.forEach((m) => map.set(m.memberId, m))
    return map
  }, [members])

  const todayStr = toLocalISO()
  const periodVisits = weekly.reduce((sum, d) => sum + (d.count ?? 0), 0)
  const todayVisits = logs.filter((a) => a.checkInTime && a.checkInTime.startsWith(todayStr)).length
  const activeCheckIns = logs.filter((a) => !a.checkOutTime).length

  const maxDayCount = useMemo(() => {
    const max = weekly.reduce((m, item) => Math.max(m, item.count ?? 0), 0)
    return max > 0 ? max : 4
  }, [weekly])

  const yLabels = useMemo(() => {
    const step = maxDayCount / 4
    return [4, 3, 2, 1, 0].map((i) => Math.round(i * step))
  }, [maxDayCount])

  async function handleCheckIn(e) {
    e.preventDefault()
    if (!checkInId.trim()) return
    try {
      await attendanceApi.checkIn(Number(checkInId.trim()))
      setMessage({ type: 'success', text: `Member #${checkInId} checked in!` })
      fetchAll()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message ?? 'Check-in failed. Verify the member ID exists.',
      })
    }
    setTimeout(() => setMessage(null), 4000)
  }

  async function handleCheckOut(attendanceId) {
    try {
      await attendanceApi.checkOut({ attendanceId })
      setMessage({ type: 'success', text: `Attendance #${attendanceId} checked out!` })
      fetchAll()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message ?? 'Check-out failed.',
      })
    }
    setTimeout(() => setMessage(null), 4000)
  }

  async function handleDelete(attendanceId) {
    if (!window.confirm(`Delete attendance record #${attendanceId}?`)) return
    try {
      await attendanceApi.delete(attendanceId)
      fetchAll()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message ?? 'Delete failed.',
      })
    }
  }

  return (
    <>
      <PageHeader
        title="Attendance"
        description="Track real member check-ins and check-outs stored in PostgreSQL."
        action={
          <select className="select" value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="all">All records</option>
            <option value="week">Last 7 days</option>
            <option value="lastweek">Previous week</option>
            <option value="month">Last 30 days</option>
          </select>
        }
      />

      <section className="panel" style={{ marginBottom: 24 }}>
        <div className="panel-heading"><h2>Quick check-in</h2></div>
        <form onSubmit={handleCheckIn} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div className="form-field" style={{ flex: 1, minWidth: 220, marginBottom: 0 }}>
            <label htmlFor="checkInId">Select Member</label>
            {members.length ? (
              <select
                id="checkInId"
                value={checkInId}
                onChange={(e) => setCheckInId(e.target.value)}
                required
              >
                <option value="" disabled>Select member</option>
                {members.map((m) => (
                  <option key={m.memberId} value={m.memberId}>
                    #{m.memberId} — {m.name} ({m.email})
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="checkInId"
                type="number"
                placeholder="Enter Member ID (e.g. 10)"
                value={checkInId}
                onChange={(e) => setCheckInId(e.target.value)}
                required
              />
            )}
          </div>
          <button className="primary-button" type="submit" style={{ marginBottom: 1 }}>
            <LogIn size={15} /> Check in
          </button>
        </form>
        {message && (
          <div
            className={message.type === 'success' ? 'success-banner' : 'error-banner'}
            style={{ marginTop: 14, marginBottom: 0 }}
          >
            {message.text}
          </div>
        )}
      </section>

      <div className="stats-grid">
        <StatCard label="Visits (selected period)" value={periodVisits} subtitle={`Filter: ${period}`} icon={CalendarCheck} />
        <StatCard label="Today's check-ins" value={todayVisits} subtitle={todayStr} icon={CalendarCheck} />
        <StatCard label="Currently checked in" value={activeCheckIns} subtitle="Open sessions" icon={LogIn} />
        <StatCard label="Total records" value={logs.length} subtitle="Rows in attendance DB" icon={CalendarCheck} />
      </div>

      <section className="panel" style={{ marginBottom: 24 }}>
        <div className="panel-heading">
          <h2>Attendance distribution by weekday</h2>
          <span style={{ color: '#64748b', fontSize: 12 }}>Based on real PostgreSQL check-in timestamps</span>
        </div>
        <div className="chart-wrap" style={{ height: 260 }}>
          <div className="chart-labels">
            {yLabels.map((lbl, idx) => <span key={`y-${idx}`}>{lbl}</span>)}
          </div>
          <div className="chart">
            {weekly.map((item, index) => (
              <div
                className="bar-group"
                key={`bar-${item.day ?? index}-${index}`}
                title={`${item.day}: ${item.count ?? 0} visits (${item.amCount ?? 0} AM, ${item.pmCount ?? 0} PM)`}
              >
                <div className="bar" style={{ width: 20, height: `${item.second ?? 0}%` }} />
                <div className="bar highlight" style={{ width: 20, height: `${item.first ?? 0}%` }} />
              </div>
            ))}
            <div className="chart-days">
              {weekly.map((item, index) => (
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
          <h2>Attendance logs ({logs.length})</h2>
        </div>
        {loading ? (
          <p style={{ padding: 20, color: '#64748b' }}>Loading attendance records…</p>
        ) : !logs.length ? (
          <p style={{ padding: 20, color: '#64748b' }}>No attendance logs found in database.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Member</th>
                  <th>Check-in Time</th>
                  <th>Check-out Time</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((row) => {
                  const member = memberMap.get(row.memberId)
                  const isActive = !row.checkOutTime
                  return (
                    <tr key={row.attendanceId}>
                      <td style={{ color: '#64748b', fontWeight: 600 }}>#{row.attendanceId}</td>
                      <td>
                        <strong>{member?.name ?? `Member #${row.memberId}`}</strong>
                        <div style={{ color: '#64748b', fontSize: 11 }}>Member ID: {row.memberId}</div>
                      </td>
                      <td>{formatDateTime(row.checkInTime)}</td>
                      <td>{formatDateTime(row.checkOutTime)}</td>
                      <td>
                        <span className={`status ${isActive ? 'expiring' : 'active'}`}>
                          {isActive ? 'Checked In' : 'Completed'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 8 }}>
                          {isActive && (
                            <button
                              type="button"
                              className="secondary-button"
                              onClick={() => handleCheckOut(row.attendanceId)}
                            >
                              <LogOut size={12} /> Check out
                            </button>
                          )}
                          <button
                            type="button"
                            className="icon-button"
                            onClick={() => handleDelete(row.attendanceId)}
                            style={{ color: '#ef4444' }}
                            title="Delete record"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
