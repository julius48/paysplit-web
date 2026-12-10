/**
 * The API contract documents request bodies but not response shapes, so list
 * endpoints are read defensively: a bare array, or an object wrapping the rows
 * under one of the common keys, with optional pagination metadata.
 */
export interface Page<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

const ROW_KEYS = ['items', 'data', 'results', 'rows', 'transactions', 'wallets', 'beneficiaries', 'rules', 'notifications', 'runs', 'activity']

export function toPage<T>(raw: unknown, fallbackLimit = 20): Page<T> {
  if (Array.isArray(raw)) return { items: raw as T[], total: raw.length, page: 1, limit: raw.length || fallbackLimit }
  const o = (raw ?? {}) as Record<string, unknown>
  let items: T[] = []
  for (const k of ROW_KEYS) {
    if (Array.isArray(o[k])) {
      items = o[k] as T[]
      break
    }
    // e.g. { data: { items: [...] } }
    const nested = o[k] as Record<string, unknown> | undefined
    if (nested && typeof nested === 'object' && Array.isArray((nested as { items?: unknown }).items)) {
      items = (nested as { items: T[] }).items
      break
    }
  }
  const meta = (o.meta ?? o.pagination ?? o) as Record<string, unknown>
  const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
  return {
    items,
    total: num(meta.total ?? meta.totalItems ?? meta.count, items.length),
    page: num(meta.page ?? meta.currentPage, 1),
    limit: num(meta.limit ?? meta.perPage ?? meta.pageSize, fallbackLimit),
  }
}

/** Unwrap `{ data: X }` when present. */
export function unwrap<T>(raw: unknown): T {
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && 'data' in raw && Object.keys(raw).length <= 3) {
    return (raw as { data: T }).data
  }
  return raw as T
}
