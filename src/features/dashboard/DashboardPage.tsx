import { lazy, Suspense, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useDashboard, useMe, useRulesSummary, useTransactions, useWallets, type TxFilters } from '../../api/hooks'
import { AccountModal } from '../../components/layout/AccountModal'
import { Icon } from '../../components/ui/Icon'
import { MetricCard } from '../../components/ui/MetricCard'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { FilterTabs, SearchField } from '../../components/ui/Table'
import { greeting, maskAccount } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import { pickNum, pickStr } from '../../lib/pick'
import { accentOf, WalletIcon } from '../destinations/walletStyle'
import { KycBanner } from '../kyc/KycBanner'
import { TransactionList } from '../transactions/TransactionList'
import { useExportCsv } from '../transactions/useExportCsv'
import { CashFlowChart } from './CashFlowChart'
import { NotificationStack } from './NotificationStack'
import { SalaryGauge } from './SalaryGauge'
import { WelcomeModal } from './WelcomeModal'
import { useDerivedSummary } from './useDerivedSummary'

// Loaded only when the checklist is opened, so the dashboard doesn't ship three form modals up front.
const SetupChecklistModal = lazy(() => import('../setup/SetupChecklistModal').then((m) => ({ default: m.SetupChecklistModal })))

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

/** "Saturday," + "December 25th, 2025" as in the Figma hero. */
function HeroDate() {
  const now = new Date()
  const weekday = now.toLocaleDateString('en-US', { weekday: 'long' })
  const month = now.toLocaleDateString('en-US', { month: 'long' })
  return (
    <p className="text-base leading-6">
      <span className="font-medium text-white">{weekday},</span>{' '}
      <span className="text-[#c1c1c1]">{month} {ordinal(now.getDate())}, {now.getFullYear()}</span>
    </p>
  )
}

export function DashboardPage() {
  const me = useMe()
  const dash = useDashboard()
  const welcome = !!(useLocation().state as { welcome?: boolean } | null)?.welcome
  const navigate = useNavigate()
  const exportCsv = useExportCsv()
  const [params, setParams] = useSearchParams()
  const setupOpen = params.get('setup') === '1'

  return (
    <div className="flex flex-col">
      <WelcomeModal initiallyOpen={welcome} />
      {setupOpen && (
        <Suspense fallback={null}>
          <SetupChecklistModal open onOpenChange={(o) => { if (!o) setParams((p) => { p.delete('setup'); return p }, { replace: true }) }} />
        </Suspense>
      )}

      {/* Hero (Figma "Dashboard hero": 341px, gradient, greeting bottom-left, notification stack centred) */}
      <section
        aria-labelledby="greeting"
        className="relative flex min-h-[260px] flex-col justify-end gap-6 overflow-hidden px-4 pt-24 pb-5 text-white sm:px-9 lg:h-[341px] lg:flex-row lg:items-end lg:justify-between lg:pt-[246px]"
        style={{ backgroundImage: 'linear-gradient(244deg, #1f2a33 0%, #050505 55%, #000 100%)' }}
      >
        <NotificationStack />
        <div className="relative flex flex-col gap-2">
          <h1 id="greeting" className="font-display text-[30px] leading-tight text-white sm:text-[38px]">
            {greeting()}, {me.data?.firstName ?? <span className="inline-block h-8 w-24 align-middle"><Skeleton className="size-full opacity-30" /></span>}!
          </h1>
          <HeroDate />
        </div>
        <div className="relative flex gap-3">
          <button
            onClick={() => exportCsv.mutate({})}
            disabled={exportCsv.isPending}
            className="flex h-[60px] items-center gap-2 rounded-xl border border-white/40 bg-[#00000033] px-5 text-sm text-white hover:bg-white/10 disabled:opacity-60"
          >
            {exportCsv.isPending ? 'Exporting…' : 'Export'} <Icon name="export" size={16} />
          </button>
          <button onClick={() => navigate('/destinations?create=wallet')} className="flex h-[60px] items-center gap-2 rounded-xl bg-brand px-5 text-sm text-white hover:bg-brand-hover">
            <Icon name="add" size={16} /> Create Wallet
          </button>
        </div>
      </section>

      <KycBanner />

      <div className="px-4 py-5 sm:px-9">
        {dash.isError ? <ErrorState error={dash.error} onRetry={() => dash.refetch()} /> : <Metrics data={dash.data} loading={dash.isPending} />}
      </div>

      {/* Panels (Figma "Dashboard panels": white, 32px radius) */}
      <div className="mx-2.5 flex flex-col gap-5 rounded-[32px] border border-line bg-white p-2 pb-3 sm:mx-5 sm:p-4 sm:pb-5">
        <div className="flex flex-col gap-5 xl:flex-row">
          <CashFlowChart />
          <SalaryPartition />
        </div>
        <div className="flex flex-col gap-5 xl:flex-row">
          <RecentActivity />
          <WalletsCard />
        </div>
      </div>
    </div>
  )
}

function Metrics({ data, loading }: { data: unknown; loading: boolean }) {
  const [hidden, setHidden] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const d = useDerivedSummary()
  const balance = pickNum(data, 'salaryAccount.balance', 'balance', 'salaryAccountBalance', 'salaryBalance') ?? d.balance
  const accNo = pickStr(data, 'salaryAccount.accountNumber', 'accountNumber') ?? d.accountNumber
  const accName = pickStr(data, 'salaryAccount.accountName', 'accountName') ?? d.accountName
  const allocated = pickNum(data, 'splitAllocation.amount', 'splitAllocation.total', 'splitAllocation.totalAllocated', 'totalAllocated', 'allocated') ?? d.allocated
  const rulesRunning = pickNum(data, 'splitAllocation.activeRules', 'splitAllocation.count', 'splitAllocation.rulesCount', 'activeRules') ?? d.activeRules
  const allocPct = pickNum(data, 'splitAllocation.percentOfSalary', 'splitAllocation.percent', 'allocatedPercent') ?? d.allocatedPct
  const walletsTotal = pickNum(data, 'wallets.total', 'wallets.totalBalance', 'walletsTotal', 'totalInWallets') ?? d.walletsTotal
  const targetWallets = pickNum(data, 'wallets.targetCount', 'wallets.withTarget', 'targetWallets') ?? d.targetWallets
  const nextRun = pickStr(data, 'nextSplitRun.date', 'nextSplitRun.expectedDate', 'nextSplitRun', 'nextSplitDate', 'nextRun.date') ?? d.nextRun
  const fundStatus = pickStr(data, 'nextSplitRun.fundStatus', 'nextSplitRun.status', 'fundStatus')
  const fundOk = !!fundStatus && /available|ready|funded/i.test(fundStatus) && !/un/i.test(fundStatus)

  if (loading)
    return (
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-[1.46fr_1fr_1fr_1fr]" role="status" aria-label="Loading summary">
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[168px] rounded-[20px]" />)}
      </div>
    )

  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-[1.46fr_1fr_1fr_1fr]">
      <div className="flex min-h-[168px] flex-col justify-end gap-3">
        <p className="text-base text-ink">Salary Account Balance</p>
        <div className="flex items-center gap-4">
          <p className="font-display text-[40px] leading-none font-bold text-ink sm:text-[50px]">{hidden ? '₦••••••' : formatMoney(balance ?? 0)}</p>
          <button onClick={() => setHidden((h) => !h)} className="rounded-lg p-0.5 hover:bg-panel" aria-label={hidden ? 'Show balance' : 'Hide balance'} aria-pressed={hidden}>
            <Icon name="eye" size={34} />
          </button>
        </div>
        <p className="flex flex-wrap gap-x-3 text-sm text-ink-2">
          <span>{accNo ? `${maskAccount(accNo)} ${accName ?? ''}` : 'No salary account yet'}</span>
          <button className="font-medium text-brand underline underline-offset-2" onClick={() => setAccountOpen(true)}>View Account Details</button>
        </p>
        <AccountModal open={accountOpen} onOpenChange={setAccountOpen} />
      </div>
      <MetricCard title="Split Allocation" to="/split-rules" value={formatMoney(allocated ?? 0)}>
        <span>{rulesRunning ? `${rulesRunning} Split running` : 'No set rule'}</span>
        <span className="flex items-center gap-1 text-success"><Icon name="arrow-up" size={16} />{allocPct ? `${allocPct}% of Salary` : '-'}</span>
      </MetricCard>
      <MetricCard title="Total in Wallets" to="/destinations" value={formatMoney(walletsTotal ?? 0)}>
        <span>Active wallets</span>
        <span className="text-ink">{d.walletCount ? `${targetWallets ?? 0} Target wallets` : 'No wallet created'}</span>
      </MetricCard>
      <MetricCard
        title="Expected Next Split Run"
        to="/split-rules"
        value={nextRun ? new Date(nextRun).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
      >
        <span>Fund Status:</span>
        <span className={`rounded-[20px] px-1.5 py-1 text-xs font-medium ${fundOk ? 'bg-success-soft text-success-badge' : 'bg-danger-soft text-danger-badge'}`}>
          {fundStatus ? fundStatus.replace(/^\w/, (c) => c.toUpperCase()) : 'Unavailable'}
        </span>
      </MetricCard>
    </div>
  )
}

function SalaryPartition() {
  const q = useRulesSummary()
  const d = useDerivedSummary()
  const s = q.data
  const salary = pickNum(s, 'monthlySalary', 'salary', 'baseline', 'monthlyIncome', 'income.monthlyAmount') ?? d.salary ?? 0
  const allocated = pickNum(s, 'totalAllocated', 'allocated') ?? d.allocated ?? 0
  const remaining = pickNum(s, 'remainder', 'remaining') ?? Math.max(0, salary - allocated)
  const wallets = pickNum(s, 'wallets', 'walletTotal', 'byDestination.wallet', 'toWallets') ?? d.toWallets ?? 0
  const bens = pickNum(s, 'beneficiaries', 'beneficiaryTotal', 'byDestination.beneficiary', 'toBeneficiaries') ?? d.toBeneficiaries ?? 0

  return (
    <section aria-labelledby="partition-h" className="flex w-full shrink-0 flex-col gap-2.5 rounded-3xl border border-line bg-panel p-2 xl:w-[420px]">
      <div className="flex h-[41px] items-center justify-between px-4 pt-1">
        <h2 id="partition-h" className="text-lg text-ink">Salary Partition</h2>
        <Link to="/split-rules" className="flex items-center gap-1 text-base text-brand hover:underline">See rules <Icon name="arrow-right-blue" size={18} /></Link>
      </div>
      <div className="flex flex-1 flex-col justify-between gap-8 rounded-[20px] border border-line bg-white px-5 pt-20 pb-5">
        {q.isPending ? <Skeleton className="mx-auto size-[200px] rounded-full" /> : <SalaryGauge salary={salary} wallets={wallets} beneficiaries={bens} remaining={remaining} />}
        <div className="grid grid-cols-2 gap-5">
          <Breakdown to="/destinations" color="bg-brand" label="Wallets" value={wallets} />
          <Breakdown to="/destinations?tab=beneficiaries" color="bg-ink" label="Beneficiaries" value={bens} />
        </div>
      </div>
    </section>
  )
}

function Breakdown({ to, color, label, value }: { to: string; color: string; label: string; value: number }) {
  return (
    <Link to={to} className="flex items-center gap-2 rounded-lg hover:bg-panel">
      <span className={`h-[38px] w-1 shrink-0 rounded-full ${color}`} aria-hidden />
      <span className="flex-1">
        <span className="block text-lg leading-6 font-medium text-ink">{formatMoney(value)}</span>
        <span className="block text-xs text-ink-2">{label}</span>
      </span>
      <Icon name="arrow-right" size={18} />
    </Link>
  )
}

function RecentActivity() {
  const [type, setType] = useState<NonNullable<TxFilters['type']>>('all')
  const [search, setSearch] = useState('')
  const q = useTransactions({ limit: 5, type, search: search.trim() || undefined })
  const items = q.data?.items ?? []
  return (
    <section aria-labelledby="recent-h" className="flex min-w-0 flex-1 flex-col gap-2.5 rounded-3xl border border-line bg-panel p-2">
      <div className="flex flex-col gap-3 px-4 pt-1 sm:min-h-[41px] sm:flex-row sm:items-center">
        <h2 id="recent-h" className="flex-1 text-lg text-ink">Recent Activity &amp; Splits</h2>
        <div className="flex flex-wrap items-center gap-3">
          <SearchField value={search} onChange={setSearch} label="Search activity" />
          <FilterTabs
            label="Filter activity"
            value={type}
            onChange={setType}
            options={[{ value: 'all', label: 'All Transactions' }, { value: 'wallet', label: 'Wallets' }, { value: 'beneficiary', label: 'Beneficiaries' }]}
          />
        </div>
      </div>
      <div className="flex min-h-[156px] flex-col overflow-hidden rounded-[20px] border border-line bg-white">
        {q.isPending ? (
          <div className="flex flex-col gap-2 p-4" role="status" aria-label="Loading activity">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : (
          <TransactionList items={items} caption="Recent activity" compact empty={<><p className="text-lg text-ink">No activity yet</p><p className="text-sm text-ink-2">Activities will be displayed here.</p></>} />
        )}
      </div>
      <div className="flex items-center justify-between gap-3 px-2.5 py-1.5 text-sm">
        <span className="text-[#7c7c7c]">{items.length ? `Showing ${items.length} of ${q.data?.total ?? items.length} activity entries` : ''}</span>
        <Link to="/transactions" className="flex items-center gap-1 text-brand hover:underline">View Full Ledger <Icon name="arrow-right-blue" size={18} /></Link>
      </div>
    </section>
  )
}

function WalletsCard() {
  const q = useWallets()
  const navigate = useNavigate()
  const wallets = q.data ?? []
  return (
    <section aria-labelledby="wallets-h" className="flex w-full shrink-0 flex-col gap-2.5 overflow-hidden rounded-3xl border border-line bg-panel p-2 xl:w-[420px]">
      <div className="flex h-[41px] items-center justify-between px-4 pt-1">
        <h2 id="wallets-h" className="text-lg text-ink">Wallets</h2>
        <Link to="/destinations" className="rounded-lg p-1 hover:bg-white" aria-label="All wallets"><Icon name="arrow-right" size={18} /></Link>
      </div>
      {q.isPending ? (
        <div className="flex flex-col gap-2" role="status" aria-label="Loading wallets">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-[71px] rounded-[22px]" />)}</div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : wallets.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
          <div>
            <p className="text-lg text-ink">No wallet yet</p>
            <p className="text-sm text-ink-2">You have no wallet to display yet. Create a wallet</p>
          </div>
          <button onClick={() => navigate('/destinations?create=wallet')} className="rounded-md bg-brand px-2 py-1 text-sm font-medium text-white hover:bg-brand-hover">
            Create Wallet
          </button>
        </div>
      ) : (
        <ul className="flex flex-col pb-[60px]">
          {wallets.slice(0, 4).map((w, i) => {
            const a = accentOf(w.accentColor)
            return (
              <li key={w.id} className={i ? '-mt-11' : ''} style={{ zIndex: i }}>
                <Link
                  to={`/destinations/wallets/${w.id}`}
                  className="relative flex h-[115px] items-start gap-2 rounded-[22px] border border-white px-3.5 pt-4 shadow-[0_-4px_14px_#0000000a]"
                  style={{ backgroundImage: `linear-gradient(180deg, ${a.soft} 0%, #ffffff 100%)` }}
                >
                  <WalletIcon color={w.accentColor} category={w.category?.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{w.name}</span>
                    <span className="block text-xs text-ink-2">{w.category?.name ?? ''}</span>
                  </span>
                  <span className="text-lg font-medium text-ink">{formatMoney(w.balance ?? w.availableBalance)}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
