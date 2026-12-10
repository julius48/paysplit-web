import type { SplitRule } from '../../api/types'
import { percentOf } from '../../lib/money'

/** Kobo a rule would take from a salary. Percentages use the original salary as the base (PRD FR-15). */
export function ruleAmount(rule: Pick<SplitRule, 'method' | 'value'>, salaryKobo: number) {
  return rule.method === 'percentage' ? percentOf(salaryKobo, Number(rule.value)) : Number(rule.value)
}

/** Sum of every *active* rule except the one being edited. */
export function allocatedByOthers(rules: SplitRule[], salaryKobo: number, excludeId?: string) {
  return rules.filter((r) => r.status === 'active' && r.id !== excludeId).reduce((sum, r) => sum + ruleAmount(r, salaryKobo), 0)
}

export const destinationName = (r: SplitRule) =>
  r.destinationName ?? r.wallet?.name ?? r.beneficiary?.accountName ?? r.beneficiary?.name ?? (r.destinationType === 'wallet' ? 'Wallet' : 'Beneficiary')
