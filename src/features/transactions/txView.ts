import type { Transaction } from '../../api/types'
import { titleCase } from '../../lib/format'

/** Display helpers so every list/detail reads transactions the same way. */
export const txAmount = (t: Transaction) => t.signedAmount ?? (t.direction === 'out' ? -(t.amount ?? 0) : t.amount)
export const txDate = (t: Transaction) => t.createdAt ?? t.date
const nameOf = (v: Transaction['destination']) => (typeof v === 'string' ? v : v?.name)
export const txTitle = (t: Transaction) => t.destinationName ?? nameOf(t.destination) ?? t.description ?? t.ruleName ?? titleCase(t.type) ?? 'Transaction'
export const txCategory = (t: Transaction) => (typeof t.category === 'string' ? t.category : t.category?.name) ?? titleCase(t.type)
export const txSource = (t: Transaction) => nameOf(t.source)
export const txDestination = (t: Transaction) => nameOf(t.destination) ?? t.destinationName
