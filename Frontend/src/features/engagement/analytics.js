export function classifyEngagement(daysSinceLastVisit, visitsInLast30Days) {
  if (daysSinceLastVisit === null || daysSinceLastVisit === undefined) return 'No Attendance History'
  if (daysSinceLastVisit >= 7) return 'Inactive'
  if (visitsInLast30Days <= 2) return 'Low Engagement'
  return 'Active'
}

export function getExpiryStatus(remainingDays) {
  if (remainingDays < 0) return 'Expired'
  if (remainingDays <= 7) return 'Expiring in 7 days'
  if (remainingDays <= 15) return 'Expiring in 15 days'
  return 'Active'
}
