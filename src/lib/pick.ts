/** Read the first defined value among dotted paths, e.g. pick(o, 'balance', 'salaryAccount.balance'). */
export function pick<T = unknown>(obj: unknown, ...paths: string[]): T | undefined {
  for (const p of paths) {
    let cur: unknown = obj
    for (const k of p.split('.')) {
      if (cur && typeof cur === 'object') cur = (cur as Record<string, unknown>)[k]
      else {
        cur = undefined
        break
      }
    }
    if (cur !== undefined && cur !== null) return cur as T
  }
  return undefined
}

export const pickNum = (obj: unknown, ...paths: string[]) => {
  const v = pick<unknown>(obj, ...paths)
  const n = typeof v === 'string' ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) ? n : undefined
}
export const pickStr = (obj: unknown, ...paths: string[]) => {
  const v = pick<unknown>(obj, ...paths)
  return typeof v === 'string' || typeof v === 'number' ? String(v) : undefined
}
