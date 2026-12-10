import { useIncome, useRules, useSalaryAccount, useWallets } from '../../api/hooks'
import { pickNum, pickStr } from '../../lib/pick'
import { ruleAmount } from '../rules/allocation'

/** Next date for a monthly payday (1–31), clamped to short months. */
export function nextPayday(day: number, from = new Date()): Date {
  const build = (y: number, m: number) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()))
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const thisMonth = build(from.getFullYear(), from.getMonth())
  return thisMonth >= today ? thisMonth : build(from.getFullYear(), from.getMonth() + 1)
}

/**
 * Figures computed from data the app already loads. The dashboard and
 * summary endpoints have undocumented response shapes, so these fill any
 * field they leave out, and the cards never show a dash for a number we
 * can work out ourselves.
 */
export function useDerivedSummary() {
  const rules = useRules()
  const income = useIncome()
  const wallets = useWallets()
  const account = useSalaryAccount()

  const salary = income.data?.monthlyAmount ? Number(income.data.monthlyAmount) : undefined
  const active = (rules.data ?? []).filter((r) => r.status === 'active')
  const amountOf = (r: (typeof active)[number]) => (salary ? ruleAmount(r, salary) : r.method === 'fixed' ? Number(r.value) : (r.amount ?? 0))
  const allocated = rules.data ? active.reduce((s, r) => s + amountOf(r), 0) : undefined
  const toWallets = rules.data ? active.filter((r) => r.destinationType === 'wallet').reduce((s, r) => s + amountOf(r), 0) : undefined
  const toBeneficiaries = rules.data ? active.filter((r) => r.destinationType === 'beneficiary').reduce((s, r) => s + amountOf(r), 0) : undefined

  const list = wallets.data
  const firstAccount = account.data?.accounts?.[0]

  return {
    salary,
    allocated,
    toWallets,
    toBeneficiaries,
    activeRules: rules.data ? active.length : undefined,
    allocatedPct: salary && allocated !== undefined ? Math.round((allocated / salary) * 100) : undefined,
    walletsTotal: list ? list.reduce((s, w) => s + Number(w.balance ?? w.availableBalance ?? 0), 0) : undefined,
    walletCount: list?.length,
    targetWallets: list ? list.filter((w) => Number(w.targetAmount) > 0).length : undefined,
    balance: pickNum(account.data, 'balance', 'availableBalance', 'ledgerBalance'),
    accountNumber: account.data?.accountNumber ?? firstAccount?.accountNumber ?? pickStr(account.data, 'account.accountNumber'),
    accountName: account.data?.accountName ?? firstAccount?.accountName ?? pickStr(account.data, 'account.accountName'),
    nextRun: income.data?.paydayDay ? nextPayday(Number(income.data.paydayDay)).toISOString() : undefined,
  }
}
