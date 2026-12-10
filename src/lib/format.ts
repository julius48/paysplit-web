export function formatDate(value: string | number | Date | null | undefined, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-GB', opts)
}

export function formatDateTime(value: string | null | undefined) {
  return formatDate(value, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function greeting(now = new Date()) {
  const h = now.getHours()
  return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening'
}

export function titleCase(s: string | null | undefined) {
  if (!s) return ''
  return s.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export function maskAccount(n: string | null | undefined) {
  if (!n) return '—'
  return n.length <= 4 ? n : '•'.repeat(Math.max(0, n.length - 4)) + n.slice(-4)
}
