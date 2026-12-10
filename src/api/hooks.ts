import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { toPage, unwrap } from '../lib/list'
import type {
  Bank, Beneficiary, Category, Country, DashboardSummary, Income, KycStatusResponse, Notification,
  NotificationPrefs, SalaryAccount, SplitRule, SplitRun, SplitSummary, Transaction, User, Wallet,
} from './types'

/** Query keys in one place so invalidation stays predictable. */
export const qk = {
  me: ['me'] as const,
  profile: ['profile'] as const,
  kyc: ['kyc'] as const,
  countries: ['countries'] as const,
  categories: ['categories'] as const,
  banks: ['banks'] as const,
  dashboard: ['dashboard'] as const,
  cashFlow: ['dashboard', 'cash-flow'] as const,
  salaryAccount: ['salary-account'] as const,
  income: ['income'] as const,
  setupProgress: ['setup-progress'] as const,
  wallets: ['wallets'] as const,
  wallet: (id: string) => ['wallets', id] as const,
  walletTx: (id: string) => ['wallets', id, 'tx'] as const,
  beneficiaries: (f?: object) => ['beneficiaries', f ?? {}] as const,
  beneficiary: (id: string) => ['beneficiary', id] as const,
  rules: (f?: object) => ['rules', f ?? {}] as const,
  rulesSummary: ['rules', 'summary'] as const,
  transactions: (f?: object) => ['transactions', f ?? {}] as const,
  transaction: (id: string) => ['transaction', id] as const,
  notifications: ['notifications'] as const,
  notifPrefs: ['notification-prefs'] as const,
  splitRuns: ['split-runs'] as const,
}

const day = 24 * 60 * 60 * 1000

// ---------- reference data ----------
export const useCountries = () =>
  useQuery({ queryKey: qk.countries, queryFn: () => api<unknown>('/kyc/countries').then((r) => toPage<Country>(r).items), staleTime: day })
export const useCategories = () =>
  useQuery({ queryKey: qk.categories, queryFn: () => api<unknown>('/categories').then((r) => toPage<Category>(r).items), staleTime: day })
export const useBanks = () =>
  useQuery({ queryKey: qk.banks, queryFn: () => api<unknown>('/banks').then((r) => toPage<Bank>(r).items), staleTime: day })

// ---------- user ----------
export const useMe = (enabled = true) =>
  useQuery({ queryKey: qk.me, queryFn: () => api<unknown>('/auth/me').then((r) => normalizeMe(r)), enabled, staleTime: 60_000 })

function normalizeMe(raw: unknown): User {
  const r = unwrap<Record<string, unknown>>(raw)
  const user = (r.user ?? r) as User
  return { ...user, onboarding: (r.onboarding as User['onboarding']) ?? user.onboarding }
}

export const useProfile = () => useQuery({ queryKey: qk.profile, queryFn: () => api<Record<string, unknown>>('/users/me/profile').then(unwrap<Record<string, unknown>>) })

// ---------- KYC ----------
export const useKycStatus = () => useQuery({ queryKey: qk.kyc, queryFn: () => api<KycStatusResponse>('/kyc/status').then(unwrap<KycStatusResponse>) })

// ---------- dashboard ----------
export const useDashboard = () => useQuery({ queryKey: qk.dashboard, queryFn: () => api<DashboardSummary>('/dashboard/summary').then(unwrap<DashboardSummary>) })
export const useCashFlow = () => useQuery({ queryKey: qk.cashFlow, queryFn: () => api<unknown>('/dashboard/cash-flow').then(unwrap<unknown>) })
export const useSalaryAccount = () => useQuery({ queryKey: qk.salaryAccount, queryFn: () => api<SalaryAccount>('/salary-account').then(unwrap<SalaryAccount>) })
export const useIncome = () => useQuery({ queryKey: qk.income, queryFn: () => api<Income | null>('/setup/income').then((r) => unwrap<Income | null>(r)) })

// ---------- wallets ----------
export const useWallets = () => useQuery({ queryKey: qk.wallets, queryFn: () => api<unknown>('/wallets').then((r) => toPage<Wallet>(r).items) })
export const useWallet = (id: string) => useQuery({ queryKey: qk.wallet(id), queryFn: () => api<Wallet>(`/wallets/${id}`).then(unwrap<Wallet>) })
export const useWalletTransactions = (id: string) =>
  useQuery({ queryKey: qk.walletTx(id), queryFn: () => api<unknown>(`/wallets/${id}/transactions`, { query: { limit: 10 } }).then((r) => toPage<Transaction>(r).items) })

// ---------- beneficiaries ----------
export const useBeneficiaries = (filters: { status?: string; search?: string } = {}) =>
  useQuery({
    queryKey: qk.beneficiaries(filters),
    queryFn: () => api<unknown>('/beneficiaries', { query: { ...filters, limit: 100 } }).then((r) => toPage<Beneficiary>(r).items),
    placeholderData: keepPreviousData,
  })
export const useBeneficiary = (id: string) => useQuery({ queryKey: qk.beneficiary(id), queryFn: () => api<Beneficiary>(`/beneficiaries/${id}`).then(unwrap<Beneficiary>) })

// ---------- split rules ----------
export const useRules = (filters: { status?: string; search?: string } = {}) =>
  useQuery({
    queryKey: qk.rules(filters),
    queryFn: () => api<unknown>('/split-rules', { query: { ...filters, limit: 100 } }).then((r) => toPage<SplitRule>(r).items),
    placeholderData: keepPreviousData,
  })
export const useRulesSummary = () => useQuery({ queryKey: qk.rulesSummary, queryFn: () => api<SplitSummary>('/split-rules/summary').then(unwrap<SplitSummary>) })

// ---------- transactions ----------
export interface TxFilters {
  page?: number
  limit?: number
  type?: 'all' | 'wallet' | 'beneficiary' | 'salary'
  direction?: 'all' | 'in' | 'out'
  status?: string
  search?: string
  from?: string
  to?: string
}
export const useTransactions = (filters: TxFilters) =>
  useQuery({
    queryKey: qk.transactions(filters),
    queryFn: () => api<unknown>('/transactions', { query: { ...filters } }).then((r) => toPage<Transaction>(r, filters.limit)),
    placeholderData: keepPreviousData,
  })
export const useTransaction = (id: string) => useQuery({ enabled: !!id, queryKey: qk.transaction(id), queryFn: () => api<Transaction>(`/transactions/${id}`).then(unwrap<Transaction>) })

// ---------- notifications ----------
export const useNotifications = () =>
  useQuery({ queryKey: qk.notifications, queryFn: () => api<unknown>('/notifications', { query: { limit: 50 } }).then((r) => toPage<Notification>(r).items), refetchInterval: 60_000 })
export const useNotificationPrefs = () => useQuery({ queryKey: qk.notifPrefs, queryFn: () => api<NotificationPrefs>('/users/me/notification-preferences').then(unwrap<NotificationPrefs>) })

// ---------- split runs ----------
export const useSplitRuns = () => useQuery({ queryKey: qk.splitRuns, queryFn: () => api<unknown>('/split-runs', { query: { limit: 10 } }).then((r) => toPage<SplitRun>(r).items) })

/** Mutation helper: run the request, then invalidate everything that could show the changed money/state. */
export function useApiMutation<TVars, TRes = unknown>(fn: (vars: TVars) => Promise<TRes>, invalidate: ReadonlyArray<readonly unknown[]> = []) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all(invalidate.map((key) => qc.invalidateQueries({ queryKey: key }))),
  })
}

/** Keys touched by anything that changes money, rules or destinations. */
export const MONEY_KEYS = [qk.dashboard, qk.wallets, ['beneficiaries'], ['beneficiary'], ['rules'], ['transactions'], qk.salaryAccount, qk.setupProgress, qk.splitRuns] as const
