export function isTokenExpired(token) {
  if (!token) return true
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

export function getTokenRole(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.role || payload.roles?.[0] || null
  } catch {
    return null
  }
}
