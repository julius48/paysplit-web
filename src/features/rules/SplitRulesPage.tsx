import clsx from 'clsx'
import { Pause, Pencil, Play, Plus, Search, Trash2, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { MONEY_KEYS, useApiMutation, useIncome, useRules, useRulesSummary, useSplitRuns } from '../../api/hooks'
import type { SplitRule } from '../../api/types'
import { StatusBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Input } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { Segmented } from '../../components/ui/Segmented'
import { EmptyState, QueryState, SkeletonRows } from '../../components/ui/States'
import { api, errorMessage } from '../../lib/api'
import { formatDate } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import { pickNum } from '../../lib/pick'
import { useSalaryBaseline } from './useSalaryBaseline'
import { KycBanner } from '../kyc/KycBanner'
import { useKycGate } from '../kyc/useKycGate'
import { allocatedByOthers, destinationName, ruleAmount } from './allocation'
import { IncomeModal } from './IncomeModal'
import { RuleFormModal, type RulePreset } from './RuleFormModal'

type Filter = 'all' | 'active' | 'paused'

export function SplitRulesPage() {
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  useEffect(() => { const t = setTimeout(() => setDebounced(search), 300); return () => clearTimeout(t) }, [search])

  const rules = useRules({ status: filter === 'all' ? undefined : filter, search: debounced || undefined })
  const [editing, setEditing] = useState<SplitRule | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [preset, setPreset] = useState<RulePreset | undefined>()
  const [incomeOpen, setIncomeOpen] = useState(false)
  const [deleting, setDeleting] = useState<SplitRule | null>(null)
  const [runOpen, setRunOpen] = useState(false)
  const gate = useKycGate()

  // Deep link from a wallet/beneficiary: /split-rules?create=1&walletId=… preselects the destination.
  useEffect(() => {
    if (params.get('create')) {
      const walletId = params.get('walletId')
      const beneficiaryId = params.get('beneficiaryId')
      setPreset(walletId ? { destinationType: 'wallet', destinationId: walletId } : beneficiaryId ? { destinationType: 'beneficiary', destinationId: beneficiaryId } : undefined)
      setEditing(null)
      setFormOpen(true)
      setParams({}, { replace: true })
    }
  }, [params, setParams])

  const toggle = useApiMutation((r: SplitRule) => api(`/split-rules/${r.id}`, { method: 'PATCH', body: { status: r.status === 'active' ? 'paused' : 'active' } }), MONEY_KEYS)
  const remove = useApiMutation((r: SplitRule) => api(`/split-rules/${r.id}`, { method: 'DELETE' }), MONEY_KEYS)

  return (
    <>
      <PageHeader
        title="Split Rules"
        crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Split Rules' }]}
        actions={
          <>
            <Button variant="secondary" onClick={() => setRunOpen(true)} disabled={!gate.approved} title={gate.approved ? undefined : 'Complete KYC to run splits'}>
              <Zap className="size-4" aria-hidden /> Run Now
            </Button>
            <Button onClick={() => { setEditing(null); setPreset(undefined); setFormOpen(true) }}>
              <Plus className="size-4" aria-hidden /> Create Rule
            </Button>
          </>
        }
      />
      <div className="flex flex-col gap-6">
        <KycBanner compact />
        <SummaryCard onEditIncome={() => setIncomeOpen(true)} />

        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-end sm:justify-between">
            <Segmented label="Filter rules" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }]} />
            <div className="sm:w-72"><Input label="Search rules" type="search" prefix={<Search className="size-4" />} value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          </div>
          <QueryState
            query={rules}
            isEmpty={(d) => d.length === 0}
            empty={<EmptyState title={filter === 'all' && !debounced ? 'No split rules yet' : 'No rules match'} description={filter === 'all' && !debounced ? 'Create a rule to send part of every salary to a wallet or a person automatically.' : 'Try a different filter or search.'} action={filter === 'all' && !debounced ? <Button size="sm" onClick={() => setFormOpen(true)}>Create your first rule</Button> : undefined} />}
          >
            {(list) => (
              <ol className="divide-y divide-line border-t border-line" aria-label="Rules in priority order">
                {[...list].sort((a, b) => a.priority - b.priority || String(a.createdAt).localeCompare(String(b.createdAt))).map((r) => (
                  <li key={r.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand" aria-label={`Priority ${r.priority}`}>{r.priority}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{r.name}</p>
                      <p className="text-sm text-ink-2">{r.destinationType === 'wallet' ? 'Wallet' : 'Beneficiary'} · {destinationName(r)}</p>
                    </div>
                    <div className="text-sm sm:w-40 sm:text-right">
                      <p className="font-semibold">{r.method === 'percentage' ? `${r.value}%` : formatMoney(r.value)}</p>
                      <p className="text-xs text-muted">{r.method === 'percentage' ? 'of salary' : 'fixed amount'}</p>
                    </div>
                    <div className="sm:w-24"><StatusBadge status={r.status} /></div>
                    <div className="flex gap-1">
                      <IconBtn label={`Edit ${r.name}`} onClick={() => { setEditing(r); setFormOpen(true) }}><Pencil className="size-4" /></IconBtn>
                      <IconBtn label={`${r.status === 'active' ? 'Pause' : 'Resume'} ${r.name}`} onClick={() => toggle.mutate(r, { onSuccess: () => toast.success(r.status === 'active' ? 'Rule paused' : 'Rule resumed'), onError: (e) => toast.error(errorMessage(e)) })}>
                        {r.status === 'active' ? <Pause className="size-4" /> : <Play className="size-4" />}
                      </IconBtn>
                      <IconBtn label={`Delete ${r.name}`} danger onClick={() => setDeleting(r)}><Trash2 className="size-4" /></IconBtn>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </QueryState>
        </Card>
        <SplitHistory />
      </div>

      <RuleFormModal open={formOpen} onOpenChange={setFormOpen} rule={editing} preset={preset} />
      <IncomeModal open={incomeOpen} onOpenChange={setIncomeOpen} />
      <RunNowModal open={runOpen} onOpenChange={setRunOpen} />
      <Modal
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        size="sm"
        title="Delete this rule?"
        description={`“${deleting?.name}” will stop running. Past splits and transactions are kept.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => deleting && remove.mutate(deleting, { onSuccess: () => { toast.success('Rule deleted'); setDeleting(null) }, onError: (e) => toast.error(errorMessage(e)) })}>Delete rule</Button>
          </>
        }
      />
    </>
  )
}

function IconBtn({ label, onClick, children, danger }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className={clsx('grid size-9 place-items-center rounded-lg border border-line', danger ? 'text-danger hover:bg-danger-soft' : 'text-ink-2 hover:bg-canvas hover:text-ink')}>
      <span aria-hidden>{children}</span>
    </button>
  )
}

function SummaryCard({ onEditIncome }: { onEditIncome: () => void }) {
  const q = useRulesSummary()
  const income = useIncome()
  const { salary: baseline } = useSalaryBaseline()
  const rules = useRules()
  return (
    <Card>
      <CardHeader title="Monthly allocation" action={<Button variant="ghost" size="sm" onClick={onEditIncome}>{income.data ? 'Edit income' : 'Set income'}</Button>} />
      <QueryState query={q} loading={<SkeletonRows rows={1} />}>
        {(s) => {
          const salary = baseline
          const allocated = pickNum(s, 'totalAllocated', 'allocated') ?? allocatedByOthers(rules.data ?? [], salary)
          const remaining = pickNum(s, 'remainder', 'remaining') ?? salary - allocated
          if (!salary) return <EmptyState title="Add your monthly salary" description="We use it to check your rules never allocate more than you earn." action={<Button size="sm" onClick={onEditIncome}>Set income</Button>} />
          const pct = Math.min(100, (allocated / salary) * 100)
          return (
            <div className="px-5 pb-5">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Stat label="Monthly salary" value={formatMoney(salary)} />
                <Stat label="Allocated by active rules" value={formatMoney(allocated)} />
                <Stat label="Stays in salary account" value={formatMoney(remaining)} />
              </dl>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-canvas" role="progressbar" aria-label="Salary allocated" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-brand-accent" style={{ width: `${pct}%` }} />
              </div>
              {income.data?.paydayDay && <p className="mt-3 text-sm text-ink-2">Expected payday: day {income.data.paydayDay} of each month (an estimate — splits run when salary actually arrives).</p>}
            </div>
          )
        }}
      </QueryState>
    </Card>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-sm text-ink-2">{label}</dt><dd className="text-2xl font-semibold">{value}</dd></div>
}

/** Run Now: preview what would move, require explicit confirmation, then show the server's result. */
function RunNowModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const rules = useRules({ status: 'active' })
  const { salary } = useSalaryBaseline()
  const run = useApiMutation(() => api<Record<string, unknown>>('/split-runs', { method: 'POST' }), MONEY_KEYS)
  useEffect(() => { if (open) run.reset() }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const result = run.data as Record<string, unknown> | undefined
  const skipped = (result?.skipped as Array<Record<string, unknown>> | undefined) ?? []

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={result ? 'Split complete' : 'Run split now?'}
      description={result ? undefined : 'Active rules run in priority order against the money currently in your salary account. Funds already split are never split again.'}
      footer={result ? <Button onClick={() => onOpenChange(false)}>Done</Button> : (
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => run.mutate(undefined)} loading={run.isPending} disabled={!rules.data?.length}>Confirm and run</Button>
        </>
      )}
    >
      {run.error && <p role="alert" className="mb-4 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{errorMessage(run.error)}</p>}
      {result ? (
        <div className="flex flex-col gap-3 text-sm">
          <p>Status: <StatusBadge status={String(result.status ?? 'success')} /></p>
          {skipped.length > 0 && (
            <div>
              <p className="font-medium">Skipped (not enough funds left):</p>
              <ul className="mt-1 list-disc pl-5 text-ink-2">{skipped.map((s, i) => <li key={i}>{String(s.ruleName ?? s.name ?? 'Rule')} — {String(s.reason ?? 'Insufficient funds')}</li>)}</ul>
            </div>
          )}
          <p className="text-ink-2">Beneficiary transfers can take a few minutes to confirm. Track them in Transactions.</p>
        </div>
      ) : (
        <QueryState query={rules} loading={<SkeletonRows rows={2} />} isEmpty={(d) => d.length === 0} empty={<p className="text-sm text-ink-2">You have no active rules to run.</p>}>
          {(list) => (
            <ol className="divide-y divide-line rounded-2xl border border-line text-sm">
              {[...list].sort((a, b) => a.priority - b.priority).map((r) => (
                <li key={r.id} className="flex justify-between gap-3 px-4 py-3">
                  <span><span className="text-muted">#{r.priority}</span> {r.name} → {destinationName(r)}</span>
                  <span className="font-medium">{r.method === 'percentage' ? `${r.value}%${salary ? ` (≈ ${formatMoney(ruleAmount(r, salary))})` : ''}` : formatMoney(r.value)}</span>
                </li>
              ))}
            </ol>
          )}
        </QueryState>
      )}
    </Modal>
  )
}

function SplitHistory() {
  const q = useSplitRuns()
  return (
    <Card className="overflow-hidden">
      <CardHeader title="Split history" />
      <QueryState query={q} loading={<SkeletonRows rows={2} />} isEmpty={(d) => d.length === 0} empty={<EmptyState title="No splits yet" description="Each time your salary is split, the result shows up here." />}>
        {(runs) => (
          <ul className="divide-y divide-line border-t border-line">
            {runs.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                <span>{formatDate(r.createdAt)} · {r.trigger === 'manual' ? 'Run Now' : 'Automatic'}</span>
                <span className="text-ink-2">Allocated {formatMoney(r.totalAllocated)}{r.remaining !== undefined ? ` · Left ${formatMoney(r.remaining)}` : ''}</span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </Card>
  )
}
