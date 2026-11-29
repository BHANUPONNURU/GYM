export function toLocalISO(date = new Date()) {
  const value = date instanceof Date ? date : new Date(`${date}T00:00:00`)
  const pad = (part) => String(part).padStart(2, '0')
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
}

export function addMonths(dateInput, months) {
  const date = new Date(`${dateInput || toLocalISO()}T00:00:00`)
  date.setMonth(date.getMonth() + Number(months))
  return toLocalISO(date)
}

export const today = () => toLocalISO()
export const formatDate = (value) => value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value)) : '—'
