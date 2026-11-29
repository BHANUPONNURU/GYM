/**
 * PulseFit API Client
 * All requests route through the Vite dev-proxy to the API Gateway (port 8000).
 *   /api/auth/**          -> auth-service
 *   /api/members/**       -> member-service
 *   /api/subscriptions/** -> subscription-service
 *   /api/attendance/**    -> attendance-service
 */
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pulsefit_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      window.dispatchEvent(new Event('auth:logout'))
    }
    return Promise.reject(err)
  },
)

export default api

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email, password) =>
    api.post('/auth/login', { email, username: email, password }).then((r) => r.data),

  register: (payload) =>
    api.post('/auth/register', payload).then((r) => r.data),

  me: () => api.get('/auth/me').then((r) => r.data),
}

// ── Members ──────────────────────────────────────────────────────────────────
export const membersApi = {
  getAll: (params) => api.get('/members', { params }).then((r) => r.data),
  getById: (id) => api.get(`/members/${id}`).then((r) => r.data),
  create: (payload) => api.post('/members', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/members/${id}`, payload).then((r) => r.data),
  delete: (id) => api.delete(`/members/${id}`).then((r) => r.data),
}

// ── Subscriptions ────────────────────────────────────────────────────────────
export const subscriptionsApi = {
  getAll: (params) => api.get('/subscriptions', { params }).then((r) => r.data),
  getByMember: (memberId) =>
    api.get(`/subscriptions/member/${memberId}`).then((r) => r.data),
  create: (payload) => api.post('/subscriptions', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/subscriptions/${id}`, payload).then((r) => r.data),
  renew: (id, payload) => api.post(`/subscriptions/${id}/renew`, payload).then((r) => r.data),
  cancel: (id) => api.post(`/subscriptions/${id}/cancel`).then((r) => r.data),
  delete: (id) => api.delete(`/subscriptions/${id}`).then((r) => r.data),
  getExpiringSoon: () =>
    api.get('/subscriptions/expiring-soon').then((r) => r.data),
}

// ── Attendance ───────────────────────────────────────────────────────────────
export const attendanceApi = {
  getAll: () => api.get('/attendance').then((r) => r.data),
  checkIn: (memberId) =>
    api.post('/attendance/checkin', { memberId }).then((r) => r.data),
  checkOut: (payload) =>
    api.post('/attendance/checkout', typeof payload === 'object' ? payload : { memberId: payload }).then((r) => r.data),
  getByMember: (memberId, params) =>
    api.get(`/attendance/member/${memberId}`, { params }).then((r) => r.data),
  getSummary: (params) =>
    api.get('/attendance/summary', { params }).then((r) => r.data),
  getToday: () => api.get('/attendance/today').then((r) => r.data),
  delete: (id) => api.delete(`/attendance/${id}`).then((r) => r.data),
}
