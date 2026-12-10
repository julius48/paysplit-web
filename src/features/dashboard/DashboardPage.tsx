import clsx from 'clsx'
import { ArrowUp, Bell, ChevronRight, Eye, EyeOff, Plus, Share } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDashboard, useMe, useNotifications, useRulesSummary, useTransactions, useWallets, type TxFilters } from '../../api/hooks'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Segmented } from '../../components/ui/Segmented'
import { EmptyState, ErrorState, QueryState, Skeleton, SkeletonRows } from '../../components/ui/States'
import { formatDate, greeting, maskAccount } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import { pickNum, pickStr } from '../../lib/pick'
import { KycBanner } from '../kyc/KycBanner'
import { TransactionList } from '../transactions/TransactionList'
import { useExportCsv } from '../transactions/useExportCsv'
import { WalletIcon } from '../destinations/walletStyle'
import { Donut } from './Donut'
import { SalaryAccountModal } from './SalaryAccountModal'
import { WelcomeModal } from './WelcomeModal'
import { useDerivedSummary } from './useDerivedSummary'

export function DashboardPage() {
  const me = useMe()
  const dash = useDashboard()
  const welcome = !!(useLocation().state as { welcome?: boolean } | null)?.welcome
  const navigate = useNavigate()
  const exportCsv = useExportCsv()

  return (
    <div className="flex flex-col gap-6">
      <WelcomeModal initiallyOpen={welcome} />
      {/* Hero */}
      <section className="-mx-4 flex flex-col gap-6 bg-[radial-gradient(ellipse_at_top,#0f3b5f_0%,#060a0f_60%,#000_100%)] px-4 pt-10 pb-8 text-white sm:-mx-9 sm:px-9 lg:flex-row lg:items-end lg:justify-between" aria-labelledby="greeting">
        <div>
          <h1 id="greeting" className="text-3xl font-normal sm:text-4xl">
            {greeting()}, {me.data?.firstName ?? <span className="inline-block h-8 w-24 align-middle"><Skeleton className="size-full opacity-30" /></span>}!
          </h1>
          <p className="mt-2 text-white/80">{formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <LatestNotification />
        <div className="flex gap-3">
          <Button variant="dark" size="lg" onClick={() => exportCsv.mutate({})} loading={exportCsv.isPending}>
            Export <Share className="size-4" aria-hidden />
          </Button>
          <Button size="lg" onClick={() => navigate('/destinations?create=wallet')}>
            <Plus className="size-4" aria-hidden /> Create Wallet
          </Button>
        </div>
      </section>

      <KycBanner />

      {dash.isError ? (
        <Card><ErrorState error={dash.error} onRetry={() => dash.refetch()} /></Card>
      ) : (
        <SummaryRow data={dash.data} loading={dash.isPending} />
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <RecentActivity />
        <div className="flex flex-col gap-6">
          <SalaryPartition />
          <WalletsCard />
        </div>
      </div>
    </div>
  )
}

function SummaryRow({ data, loading }: { data: unknown; loading: boolean }) {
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
  const walletCount = pickNum(data, 'wallets.count', 'wallets.active', 'wallets.activeCount', 'walletCount') ?? d.walletCount
  const targetWallets = pickNum(data, 'wallets.targetCount', 'wallets.withTarget', 'targetWallets') ?? d.targetWallets
  const nextRun = pickStr(data, 'nextSplitRun.date', 'nextSplitRun.expectedDate', 'nextSplitRun', 'nextSplitDate', 'nextRun.date') ?? d.nextRun
  const fundStatus = pickStr(data, 'nextSplitRun.fundStatus', 'nextSplitRun.status', 'fundStatus')

  if (loading)
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Loading summary">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36" />)}
      </div>
    )

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div className="flex flex-col justify-center gap-2 py-2">
        <p className="text-ink-2">Salary Account Balance</p>
        <div className="flex items-center gap-3">
          <p className="text-4xl font-semibold tracking-tight sm:text-5xl">{hidden ? '₦ ••••••' : formatMoney(balance)}</p>
          <button onClick={() => setHidden((h) => !h)} className="rounded-lg p-1.5 text-ink hover:bg-white" aria-label={hidden ? 'Show balance' : 'Hide balance'} aria-pressed={hidden}>
            {hidden ? <EyeOff className="size-6" aria-hidden /> : <Eye className="size-6" aria-hidden />}
          </button>
        </div>
        <p className="text-sm text-ink-2">
          {accNo ? `${maskAccount(accNo)} ${accName ?? ''}` : 'No salary account yet'} ·{' '}
          <button className="text-brand underline-offset-2 hover:underline" onClick={() => setAccountOpen(true)}>View Account Details</button>
        </p>
        <SalaryAccountModal open={accountOpen} onOpenChange={setAccountOpen} />
      </div>
      <StatCard title="Split Allocation" to="/split-rules" value={formatMoney(allocated)}>
        <span>{rulesRunning ?? 0} {rulesRunning === 1 ? 'split' : 'splits'} running</span>
        {allocPct !== undefined && <span className="flex items-center gap-1 text-success"><ArrowUp className="size-3.5" aria-hidden />{allocPct}% of Salary</span>}
      </StatCard>
      <StatCard title="Total in Wallets" to="/destinations" value={formatMoney(walletsTotal)}>
        <span>{walletCount ?? 0} active {walletCount === 1 ? 'wallet' : 'wallets'}</span>
        <span>{targetWallets ?? 0} target wallets</span>
      </StatCard>
      <StatCard title="Expected Next Split Run" to="/split-rules" value={nextRun ? formatDate(nextRun) : 'Not scheduled'}>
        <span>Fund status:</span>
        <Badge tone={fundStatus && /available|ready|funded/i.test(fundStatus) && !/un/i.test(fundStatus) ? 'success' : 'danger'}>{fundStatus ?? 'Awaiting salary'}</Badge>
      </StatCard>
    </div>
  )
}

function StatCard({ title, value, to, children }: { title: string; value: string; to: string; children: React.ReactNode }) {
  return (
    <Link to={to} className="group flex flex-col justify-between gap-5 rounded-[var(--radius-card)] bg-gradient-to-b from-brand-soft to-white p-5 transition-shadow hover:shadow-md">
      <span className="flex items-center justify-between text-ink">
        {title}
        <ChevronRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
      <span className="text-3xl font-semibold tracking-tight">{value}</span>
      <span className="flex items-center justify-between gap-2 text-sm text-ink-2">{children}</span>
    </Link>
  )
}

function LatestNotification() {
  const { data } = useNotifications()
  const latest = data?.[0]
  if (!latest) return null
  return (
    <Link to="/notifications" className="hidden max-w-sm rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur hover:bg-white/10 lg:block">
      <span className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2"><Bell className="size-4" aria-hidden /> Notification</span>
        <span className="flex items-center text-brand-accent">View <ChevronRight className="size-4" aria-hidden /></span>
      </span>
      <span className="mt-4 line-clamp-3 block text-lg leading-snug">{latest.title ?? latest.message ?? latest.body}</span>
    </Link>
  )
}

function RecentActivity() {
  const [type, setType] = useState<NonNullable<TxFilters['type']>>('all')
  const q = useTransactions({ limit: 5, type })
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 px-5 pt-5 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-medium">Recent Activity &amp; Splits</h2>
        <Segmented label="Filter activity" value={type} onChange={setType} options={[{ value: 'all', label: 'All Transactions' }, { value: 'wallet', label: 'Wallets' }, { value: 'beneficiary', label: 'Beneficiaries' }]} />
      </div>
      <QueryState query={q} isEmpty={(d) => d.items.length === 0} empty={<EmptyState title="No activity yet" description="Your salary credits, wallet allocations and transfers will appear here." />}>
        {(d) => (
          <>
            <TransactionList items={d.items} caption="Recent activity" />
            <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm">
              <span className="text-muted">Showing {d.items.length} of {d.total} activity entries</span>
              <Link to="/transactions" className="flex items-center gap-1 text-brand hover:underline">View Full Ledger <ChevronRight className="size-4" aria-hidden /></Link>
            </div>
          </>
        )}
      </QueryState>
    </Card>
  )
}

function SalaryPartition() {
  const q = useRulesSummary()
  const d = useDerivedSummary()
  return (
    <Card>
      <CardHeader title="Salary Partition" action={<Link to="/split-rules" className="flex items-center gap-1 text-sm text-brand hover:underline">See rules <ChevronRight className="size-4" aria-hidden /></Link>} />
      <QueryState query={q} loading={<SkeletonRows rows={2} />}>
        {(s) => {
          const salary = pickNum(s, 'monthlySalary', 'salary', 'baseline', 'monthlyIncome', 'income.monthlyAmount') ?? d.salary ?? 0
          const allocated = pickNum(s, 'totalAllocated', 'allocated') ?? d.allocated ?? 0
          const remaining = pickNum(s, 'remainder', 'remaining') ?? Math.max(0, salary - allocated)
          const wallets = pickNum(s, 'wallets', 'walletTotal', 'byDestination.wallet', 'toWallets') ?? d.toWallets
          const bens = pickNum(s, 'beneficiaries', 'beneficiaryTotal', 'byDestination.beneficiary', 'toBeneficiaries') ?? d.toBeneficiaries
          const leftPct = salary > 0 ? Math.round((remaining / salary) * 100) : 0
          if (!salary)
            return <EmptyState title="Set your monthly salary" description="Add your income so we can show how it is partitioned." action={<Link className="text-sm font-medium text-brand hover:underline" to="/split-rules">Go to split rules</Link>} />
          return (
            <div className="px-5 pb-5">
              <Donut
                allocated={allocated}
                total={salary}
                label={`${formatMoney(allocated)} of ${formatMoney(salary)} allocated, ${formatMoney(remaining)} remaining`}
                center={<div><p className="text-xs text-ink-2">Salary Remaining</p><p className="text-xl font-semibold">{formatMoney(remaining)}</p><p className="text-xs text-success">{leftPct}% Left</p></div>}
              />
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Legend color="bg-brand-accent" label="Wallets" value={wallets} />
                <Legend color="bg-ink" label="Beneficiaries" value={bens} />
              </div>
            </div>
          )
        }}
      </QueryState>
    </Card>
  )
}

function Legend({ color, label, value }: { color: string; label: string; value?: number }) {
  return (
    <div className="flex gap-3">
      <span className={clsx('w-1 rounded-full', color)} aria-hidden />
      <div>
        <p className="font-semibold">{formatMoney(value)}</p>
        <p className="text-xs text-ink-2">{label}</p>
      </div>
    </div>
  )
}

function WalletsCard() {
  const q = useWallets()
  return (
    <Card>
      <CardHeader title="Wallets" action={<Link to="/destinations" className="rounded-lg p-1 hover:bg-canvas" aria-label="All wallets"><ChevronRight className="size-5" aria-hidden /></Link>} />
      <QueryState query={q} loading={<SkeletonRows rows={3} />} isEmpty={(d) => d.length === 0} empty={<EmptyState title="No wallets yet" description="Create a wallet to start saving toward a goal." action={<Link className="text-sm font-medium text-brand hover:underline" to="/destinations?create=wallet">Create wallet</Link>} />}>
        {(wallets) => (
          <ul className="flex flex-col gap-2 px-3 pb-3">
            {wallets.slice(0, 4).map((w) => (
              <li key={w.id}>
                <Link to={`/destinations/wallets/${w.id}`} className="flex items-center gap-3 rounded-2xl p-3 hover:bg-canvas">
                  <WalletIcon color={w.accentColor} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{w.name}</p>
                    <p className="text-xs text-ink-2">{w.category?.name ?? ''}</p>
                  </div>
                  <p className="font-semibold">{formatMoney(w.balance ?? w.availableBalance)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </Card>
  )
}
