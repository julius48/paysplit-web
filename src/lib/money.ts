/**
 * All amounts travel as integer kobo (minor units). We only convert at the edges:
 * parse user input -> kobo with string arithmetic (no float rounding), and format
 * kobo -> display with Intl.
 */
const formatters = new Map<string, Intl.NumberFormat>()

export function formatMoney(kobo: number | null | undefined, currency = 'NGN', opts: { signed?: boolean } = {}) {
  if (kobo === null || kobo === undefined || Number.isNaN(Number(kobo))) return '—'
  const key = currency
  let f = formatters.get(key)
  if (!f) {
    f = new Intl.NumberFormat('en-NG', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 2 })
    formatters.set(key, f)
  }
  const value = Number(kobo) / 100
  const text = f.format(Math.abs(value))
  if (opts.signed) return (value < 0 ? '-' : value > 0 ? '+' : '') + text
  return value < 0 ? '-' + text : text
}

/** "1,500.5" -> 150050. Returns null for anything that is not a valid non-negative amount with ≤2 decimals. */
export function parseMoneyToKobo(input: string): number | null {
  const clean = input.replace(/[,\s₦]/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null
  const [whole, frac = ''] = clean.split('.')
  const kobo = Number(whole) * 100 + Number(frac.padEnd(2, '0'))
  return Number.isSafeInteger(kobo) ? kobo : null
}

export function koboToInput(kobo: number | null | undefined) {
  if (kobo === null || kobo === undefined) return ''
  const n = Number(kobo)
  return n % 100 === 0 ? String(n / 100) : (n / 100).toFixed(2)
}

/** Percentage of salary -> kobo, rounded down so allocations can never exceed the salary. */
export function percentOf(kobo: number, percent: number) {
  return Math.floor((kobo * Math.round(percent * 100)) / 10000)
}
