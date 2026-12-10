import { useIncome, useRulesSummary } from '../../api/hooks'
import { pickNum } from '../../lib/pick'

/**
 * Monthly salary (kobo) that rules are checked against. Reads the summary
 * endpoint first and falls back to the saved income, so the over-allocation
 * check never silently turns off because a field name differs.
 */
export function useSalaryBaseline() {
  const summary = useRulesSummary()
  const income = useIncome()
  const fromSummary = pickNum(summary.data, 'monthlySalary', 'salary', 'baseline', 'monthlyIncome', 'income.monthlyAmount')
  const fromIncome = income.data?.monthlyAmount ? Number(income.data.monthlyAmount) : undefined
  return { salary: fromSummary || fromIncome || 0, isPending: summary.isPending && income.isPending }
}
