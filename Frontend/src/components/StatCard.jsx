export default function StatCard({ label, value, subtitle, trend, icon: Icon, direction = 'up' }) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <div className="stat-icon">
          <Icon size={17} />
        </div>
      </div>
      <h2>{value}</h2>
      {trend ? (
        <span className={`trend ${direction}`}>
          <span>{direction === 'up' ? '↗' : '↘'}</span>
          {trend}
        </span>
      ) : (
        <span style={{ color: '#64748b', fontSize: 12, fontWeight: 500 }}>
          {subtitle ?? 'Live from PostgreSQL'}
        </span>
      )}
    </article>
  )
}
