export function formatDate(value: string | number | Date | null | undefined, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-US', opts)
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
  return n.length <= 4 ? n : '*****' + n.slice(-4)
}

/** Figma table date: "Nov 21, 2025 | 12:00PM". */
export function formatDateBar(value: string | null | undefined) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }).replace(' ', '')
  return `${formatDate(d)} | ${time}`
}
