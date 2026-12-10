import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { MONEY_KEYS, useApiMutation, useRules, useRulesSummary } from '../../api/hooks'
import type { SplitRule } from '../../api/types'
import { StatusBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { MaskIcon } from '../../components/ui/MaskIcon'
import { Modal } from '../../components/ui/Modal'
import { PageBody, PageHeader } from '../../components/ui/PageHeader'
import { ErrorState, QueryState, Skeleton, SkeletonRows } from '../../components/ui/States'
import { FilterTabs, RowBox, SearchField, TableCard, td, th, tr } from '../../components/ui/Table'
import { api, errorMessage } from '../../lib/api'
import { formatDateBar } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import { pickNum } from '../../lib/pick'
import { useKycGate } from '../kyc/useKycGate'
import { allocatedByOthers, destinationName, ruleAmount } from './allocation'
import { IncomeModal } from './IncomeModal'
import { RuleFormModal, type RulePreset } from './RuleFormModal'
import { useSalaryBaseline } from './useSalaryBaseline'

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
  const { salary } = useSalaryBaseline()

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

  const list = [...(rules.data ?? [])].sort((a, b) => a.priority - b.priority || String(a.createdAt).localeCompare(String(b.createdAt)))
  const filtered = filter === 'all' && !debounced

  return (
    <>
      <PageHeader
        title="Split Rules"
        crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Split Rules' }]}
        actions={
          <>
            <Button variant="secondary" size="md" onClick={() => setRunOpen(true)} disabled={!gate.approved} title={gate.approved ? undefined : 'Complete KYC to run splits'}>
              Run Now
            </Button>
            <Button size="md" onClick={() => { setEditing(null); setPreset(undefined); setFormOpen(true) }}>
              <Icon name="add" size={16} /> Add New Rule
            </Button>
          </>
        }
      />
      <PageBody className="flex flex-col gap-4">
        <SummaryCard onEditIncome={() => setIncomeOpen(true)} />

        <TableCard
          title="All Salary Rules"
          tools={
            <>
              <SearchField value={search} onChange={setSearch} label="Search rules" />
              <FilterTabs label="Filter rules" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }]} />
            </>
          }
          footer={list.length ? <span>Showing {list.length} of {list.length} rules</span> : undefined}
        >
          {rules.isPending ? (
            <div className="flex flex-col gap-2 p-4" role="status" aria-label="Loading rules">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : rules.isError ? (
            <ErrorState error={rules.error} onRetry={() => rules.refetch()} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <caption className="sr-only">Split rules in priority order</caption>
                <thead>
                  <tr>
                    <th scope="col" className={clsx(th, 'w-[42px]')}><RowBox /></th>
                    <th scope="col" className={clsx(th, 'text-[13px]')}>Rule Name</th>
                    <th scope="col" className={clsx(th, 'text-[13px]')}>Destination</th>
                    <th scope="col" className={th}>Method</th>
                    <th scope="col" className={th}>Date Created</th>
                    <th scope="col" className={th}>Allocated This Month</th>
                    <th scope="col" className={th}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {list.length === 0 && (
                    <tr className={tr}>
                      <td colSpan={7} className="py-14 text-center">
                        <p className="text-lg text-ink">{filtered ? 'No split rule yet' : 'No rules match'}</p>
                        <p className="text-sm text-ink-2">{filtered ? 'Rules you create will be displayed here.' : 'Try a different filter or search.'}</p>
                      </td>
                    </tr>
                  )}
                  {list.map((r) => (
                    <tr key={r.id} className={tr}>
                      <td className={td}><RowBox /></td>
                      <td className={td}>{r.name}{r.status === 'paused' && <span className="ml-2 rounded-[20px] bg-panel px-1.5 py-1 text-xs font-medium text-ink-2">Paused</span>}</td>
                      <td className={clsx(td, 'max-w-[329px] truncate')}>{destinationName(r)}{r.destinationType === 'wallet' ? ' (wallet)' : r.beneficiary?.bankName ? ` (${r.beneficiary.bankName})` : ''}</td>
                      <td className={td}>{r.method === 'percentage' ? `${r.value}%` : formatMoney(r.value)}</td>
                      <td className={td}>{formatDateBar(r.createdAt)}</td>
                      <td className={clsx(td, 'font-medium text-black')}>{formatMoney(pickNum(r, 'allocatedThisMonth', 'allocated', 'amount') ?? (salary ? ruleAmount(r, salary) : r.method === 'fixed' ? Number(r.value) : 0))}</td>
                      <td className={td}>
                        <div className="flex items-center justify-end gap-3">
                          <IconBtn label={`${r.status === 'active' ? 'Pause' : 'Resume'} ${r.name}`} onClick={() => toggle.mutate(r, { onSuccess: () => toast.success(r.status === 'active' ? 'Rule paused' : 'Rule resumed'), onError: (e) => toast.error(errorMessage(e)) })}>
                            {r.status === 'active' ? <Icon name="pause" size={18} /> : <MaskIcon name="arrow-right" size={18} className="text-success" />}
                          </IconBtn>
                          <IconBtn label={`Edit ${r.name}`} onClick={() => { setEditing(r); setFormOpen(true) }}><Icon name="edit" size={18} /></IconBtn>
                          <IconBtn label={`Delete ${r.name}`} onClick={() => setDeleting(r)}><Icon name="trash" size={18} /></IconBtn>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TableCard>
      </PageBody>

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

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="grid size-7 place-items-center rounded-md hover:bg-panel">
      <span aria-hidden className="flex">{children}</span>
    </button>
  )
}

/** Figma bar colours, in rule order. */
const SEGMENT = ['#33a7f5', '#33f5f1', '#121212', '#0c466d', '#0f3795', '#1f97e8', '#0f9523', '#8a38f5']
const LEGEND = (c: string) => (c === '#121212' ? '#171918' : c)
const STRIPES = 'repeating-linear-gradient(45deg, rgba(255,255,255,.22) 0 3px, transparent 3px 8.15px)'

function SummaryCard({ onEditIncome }: { onEditIncome: () => void }) {
  const q = useRulesSummary()
  const { salary } = useSalaryBaseline()
  const rules = useRules()
  const active = [...(rules.data ?? [])].filter((r) => r.status === 'active').sort((a, b) => a.priority - b.priority)
  const allocated = pickNum(q.data, 'totalAllocated', 'allocated') ?? allocatedByOthers(rules.data ?? [], salary)
  const remaining = pickNum(q.data, 'remainder', 'remaining') ?? Math.max(0, salary - allocated)
  const pct = salary > 0 ? Math.round((allocated / salary) * 100) : 0
  const segs = active.map((r, i) => ({ id: r.id, name: destinationName(r), color: SEGMENT[i % SEGMENT.length], share: salary > 0 ? ruleAmount(r, salary) / salary : 0 }))

  return (
    <section aria-labelledby="baseline-h" className="flex flex-col gap-[34px] rounded-[20px] bg-gradient-to-b from-brand-soft to-transparent p-5 sm:p-[30px]">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex flex-col gap-1.5">
          <h2 id="baseline-h" className="text-xs text-ink-2">Monthly Salary Baseline</h2>
          {q.isPending && rules.isPending ? <Skeleton className="h-9 w-44" /> : salary ? (
            <p className="text-[28px] font-medium text-ink">{formatMoney(salary)}</p>
          ) : (
            <button onClick={onEditIncome} className="text-left text-base font-medium text-brand underline underline-offset-2">Set your monthly salary</button>
          )}
        </div>
        <dl className="flex gap-7">
          <div className="flex flex-col gap-1"><dt className="text-xs text-ink-2">Total Allocated</dt><dd className="text-lg font-medium text-ink">{formatMoney(allocated)}</dd></div>
          <div className="flex flex-col gap-1"><dt className="text-xs text-ink-2">Spend Account Remainder</dt><dd className="text-lg font-medium text-[#0f9523]">{formatMoney(remaining)}</dd></div>
        </dl>
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p><span className="text-[#696969]">Allocation Progress:</span><span className="font-medium text-[#121212]">{pct}% of Salary</span></p>
          <p className="text-[#696969]">{formatMoney(remaining)} unallocated</p>
        </div>
        <div className="py-2">
          <div className="flex h-[26px] overflow-hidden rounded-lg bg-[#ecececab]" role="img" aria-label={`${pct}% of salary allocated across ${segs.length} active rules; ${formatMoney(remaining)} unallocated`}>
            {segs.map((sg) => <span key={sg.id} className="h-full" style={{ width: `${Math.min(100, sg.share * 100)}%`, backgroundColor: sg.color, backgroundImage: STRIPES }} />)}
          </div>
        </div>
        <ul className="flex flex-wrap gap-x-[18px] gap-y-2" aria-label="Legend">
          {segs.map((sg) => (
            <li key={sg.id} className="flex items-center gap-2 text-sm text-ink"><span className="size-2.5 rounded-[40px]" style={{ background: LEGEND(sg.color) }} aria-hidden />{sg.name}</li>
          ))}
          <li className="flex items-center gap-2 text-sm text-ink"><span className="size-2.5 rounded-[40px] bg-[#d7d7d7]" aria-hidden />Spend Balance</li>
        </ul>
      </div>
    </section>
  )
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
