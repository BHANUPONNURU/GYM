export const PLANS = [
  { id: 'MONTHLY', name: 'Monthly', duration: '1 month', price: 1500 },
  { id: 'QUARTERLY', name: 'Quarterly', duration: '3 months', price: 4000 },
  { id: 'HALF_YEARLY', name: 'Half yearly', duration: '6 months', price: 7000 },
  { id: 'YEARLY', name: 'Yearly', duration: '12 months', price: 12000 },
]
export function getSubscriptionStatus(expiryDate) {
  if (!expiryDate) return 'Inactive'
  const days = Math.ceil((new Date(expiryDate) - new Date()) / 86400000)
  if (days < 0) return 'Inactive'
  if (days <= 7) return 'Expiring'
  return 'Active'
}
