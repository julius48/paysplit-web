import type { Transaction } from '../../api/types'
import { titleCase } from '../../lib/format'

/** Display helpers so every list/detail reads transactions the same way. */
export const isOut = (t: Transaction) => t.direction === 'out' || (t.direction as string) === 'debit'
export const txAmount = (t: Transaction) => t.signedAmount ?? (isOut(t) ? -(t.amount ?? 0) : t.amount)

/** Which colour family a row uses in the Figma tables: wallet moves blue, payouts red, money in green. */
export type TxKind = 'wallet' | 'beneficiary' | 'credit'
export function txKind(t: Transaction): TxKind {
  const amt = txAmount(t) ?? 0
  if (amt > 0 && !isOut(t)) return 'credit'
  const type = `${t.type ?? ''} ${typeof t.destination === 'object' ? t.destination?.type ?? '' : ''}`.toLowerCase()
  return /benef|transfer|payout/.test(type) ? 'beneficiary' : 'wallet'
}
export const KIND_TEXT: Record<TxKind, string> = { wallet: 'text-brand!', beneficiary: 'text-danger!', credit: 'text-success!' }
export const txDate = (t: Transaction) => t.createdAt ?? t.date
const nameOf = (v: Transaction['destination']) => (typeof v === 'string' ? v : v?.name)
export const txTitle = (t: Transaction) => t.destinationName ?? nameOf(t.destination) ?? t.description ?? t.ruleName ?? titleCase(t.type) ?? 'Transaction'
export const txCategory = (t: Transaction) => (typeof t.category === 'string' ? t.category : t.category?.name) ?? titleCase(t.type)
export const txSource = (t: Transaction) => nameOf(t.source)
export const txDestination = (t: Transaction) => nameOf(t.destination) ?? t.destinationName
