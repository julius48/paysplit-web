import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { MONEY_KEYS, useApiMutation, useBeneficiaries, useTransactions, useWallets } from '../../api/hooks'
import type { TxFilters } from '../../api/hooks'
import type { Beneficiary } from '../../api/types'
import { Chip } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Modal } from '../../components/ui/Modal'
import { PageBody, PageHeader } from '../../components/ui/PageHeader'
import { Segmented } from '../../components/ui/Segmented'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { FilterTabs, Pagination, RowBox, SearchField, TableCard, td, th, tr } from '../../components/ui/Table'
import { api, errorMessage } from '../../lib/api'
import { maskAccount } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import { TransactionList } from '../transactions/TransactionList'
import { BeneficiaryFormModal } from './BeneficiaryFormModal'
import { BeneficiaryEditModal } from './BeneficiaryEditModal'
import { WalletFormModal } from './WalletFormModal'
import { accentOf, WalletIcon, WalletProgress } from './walletStyle'

type Tab = 'wallets' | 'beneficiaries'

/** Figma "Destinations": Wallets / Beneficiary tabs inside the page body, create action on the right. */
export function DestinationsPage() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'beneficiaries' ? 'beneficiaries' : 'wallets'
  const [walletOpen, setWalletOpen] = useState(false)
  const [benOpen, setBenOpen] = useState(false)

  useEffect(() => {
    const c = params.get('create')
    if (c === 'wallet') setWalletOpen(true)
    if (c === 'beneficiary') setBenOpen(true)
    if (c) { params.delete('create'); setParams(params, { replace: true }) }
  }, [params, setParams])

  return (
    <>
      <PageHeader title="Destinations" crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Destinations' }]} />
      <PageBody className="flex flex-col gap-4">
        <div className="flex min-h-[41px] flex-wrap items-center justify-between gap-3 px-2 sm:px-4">
          <Segmented<Tab> label="Destination type" value={tab} onChange={(v) => setParams(v === 'wallets' ? {} : { tab: v }, { replace: true })} options={[{ value: 'wallets', label: 'Wallets' }, { value: 'beneficiaries', label: 'Beneficiary' }]} />
          {tab === 'wallets' ? (
            <Button size="sm" onClick={() => setWalletOpen(true)}><Icon name="add" size={16} /> Create Wallet</Button>
          ) : (
            <Button size="sm" onClick={() => setBenOpen(true)}><Icon name="add" size={16} /> Add beneficiary</Button>
          )}
        </div>
        {tab === 'wallets' ? <WalletsTab onCreate={() => setWalletOpen(true)} /> : <BeneficiariesTab onCreate={() => setBenOpen(true)} />}
      </PageBody>
      <WalletFormModal open={walletOpen} onOpenChange={setWalletOpen} />
      <BeneficiaryFormModal open={benOpen} onOpenChange={setBenOpen} />
    </>
  )
}

const created = (v?: string) => {
  if (!v) return ''
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? '' : `${d.toLocaleDateString('en-US', { month: 'short' })} ${d.getDate()} ${d.getFullYear()}`
}

function WalletsTab({ onCreate }: { onCreate: () => void }) {
  const q = useWallets()
  return (
    <>
      {q.isPending ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading wallets">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-[290px] rounded-[20px]" />)}</div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.data.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-[20px] border border-line px-6 py-14 text-center">
          <div><p className="text-lg text-ink">No wallet yet</p><p className="text-sm text-ink-2">You have no wallet to display yet. Create a wallet</p></div>
          <button onClick={onCreate} className="rounded-md bg-brand px-2 py-1 text-sm font-medium text-white hover:bg-brand-hover">Create Wallet</button>
        </div>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {q.data.map((w) => {
            const bal = w.balance ?? w.availableBalance ?? 0
            const pct = w.targetAmount ? Math.min(100, Math.round((bal / w.targetAmount) * 100)) : null
            const a = accentOf(w.accentColor)
            return (
              <li key={w.id} className="flex flex-col gap-[34px] rounded-[20px] p-[30px]" style={{ backgroundImage: `linear-gradient(180deg, ${a.soft} 0%, ${a.soft}00 100%)` }}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-[9px]">
                    <WalletIcon color={w.accentColor} category={w.category?.name} size={53} />
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-medium text-black">{w.name}</h3>
                      <p className="text-xs text-ink-2">{w.category?.name}</p>
                    </div>
                  </div>
                  <p className="shrink-0 text-[24px] text-ink 2xl:text-[28px]">{formatMoney(bal)}</p>
                </div>
                <div>
                  {pct !== null ? (
                    <>
                      <div className="flex justify-between text-xs"><span className="font-medium text-[#696969]">Target: {formatMoney(w.targetAmount)}</span><span className="font-semibold text-black">{pct}%</span></div>
                      <WalletProgress pct={pct} label={`${w.name}: ${pct}% of target`} />
                    </>
                  ) : <p className="flex h-[56px] items-center text-xs font-medium text-[#696969]">No target amount</p>}
                </div>
                <div className="flex flex-col gap-5">
                  <div aria-hidden className="h-px" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #e7e7f4 0 3px, transparent 3px 6.16px)' }} />
                  <div className="flex items-center justify-between">
                    <p className="flex gap-2 text-sm leading-[1.5] text-[#727272]"><span>Created:</span><span>{created(w.createdAt)}</span></p>
                    <Link to={`/destinations/wallets/${w.id}`} className="flex items-center gap-1 rounded-[56px] px-3 py-2 text-xs font-medium text-[#121212] hover:bg-white/60" aria-label={`View wallet ${w.name}`}>
                      View wallet <Icon name="arrow-right-sm" size={14} />
                    </Link>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <WalletActivity />
    </>
  )
}

/** "All Wallet Activity": wallet transactions, Money in / Money out. */
function WalletActivity() {
  const [direction, setDirection] = useState<NonNullable<TxFilters['direction']>>('all')
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(1)
  useEffect(() => { const t = setTimeout(() => { setDebounced(search); setPage(1) }, 300); return () => clearTimeout(t) }, [search])
  const limit = 10
  const q = useTransactions({ type: 'wallet', direction, search: debounced || undefined, page, limit })
  const items = q.data?.items ?? []
  const total = q.data?.total ?? 0
  const navigate = useNavigate()
  return (
    <TableCard
      title="All Wallet Activity"
      tools={
        <>
          <SearchField value={search} onChange={setSearch} label="Search wallet activity" />
          <FilterTabs label="Filter wallet activity" value={direction} onChange={(v) => { setDirection(v); setPage(1) }} options={[{ value: 'all', label: 'All' }, { value: 'in', label: 'Money in' }, { value: 'out', label: 'Money out' }]} />
        </>
      }
      footer={items.length ? <><span>Showing {items.length} of {total.toLocaleString('en-US')} activity entries</span><Pagination page={page} totalPages={Math.max(1, Math.ceil(total / limit))} onPage={setPage} /></> : undefined}
    >
      {q.isPending ? (
        <div className="flex flex-col gap-2 p-4" role="status" aria-label="Loading wallet activity">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <TransactionList items={items} caption="All wallet activity" onOpen={(t) => navigate(`/transactions/${t.id}`)} empty={<><p className="text-lg text-ink">No activity yet</p><p className="text-sm text-ink-2">Activities will be displayed here.</p></>} />
      )}
    </TableCard>
  )
}

const nextSplit = (b: Beneficiary) => {
  const r = b.rule ?? b.splitRule
  const v = (r as { nextRunAt?: string } | null | undefined)?.nextRunAt
  if (!r || r.status !== 'active') return '-'
  if (!v) return 'Next payday'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return '-'
  const n = d.getDate()
  const sfx = ['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th'
  return `${d.toLocaleDateString('en-US', { month: 'short' })} ${n}${sfx}`
}

function BeneficiariesTab({ onCreate }: { onCreate: () => void }) {
  const [status, setStatus] = useState<'all' | 'active' | 'paused'>('all')
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [editing, setEditing] = useState<Beneficiary | null>(null)
  const [deleting, setDeleting] = useState<Beneficiary | null>(null)
  useEffect(() => { const t = setTimeout(() => setDebounced(search), 300); return () => clearTimeout(t) }, [search])
  const q = useBeneficiaries({ status: status === 'all' ? undefined : status, search: debounced || undefined })
  const del = useApiMutation((b: Beneficiary) => api(`/beneficiaries/${b.id}`, { method: 'DELETE' }), MONEY_KEYS)
  const navigate = useNavigate()
  const list = q.data ?? []
  const unfiltered = status === 'all' && !debounced

  return (
    <>
      <TableCard
        title="All Beneficiary"
        tools={
          <>
            <SearchField value={search} onChange={setSearch} label="Search beneficiaries" />
            <FilterTabs label="Filter beneficiaries" value={status} onChange={setStatus} options={[{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }]} />
          </>
        }
        footer={list.length ? <span>Showing {list.length} of {list.length} beneficiaries</span> : undefined}
      >
        {q.isPending ? (
          <div className="flex flex-col gap-2 p-4" role="status" aria-label="Loading beneficiaries">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <caption className="sr-only">Beneficiaries</caption>
              <thead>
                <tr>
                  <th scope="col" className={`${th} w-[42px]`}><RowBox /></th>
                  <th scope="col" className={`${th} text-[13px]`}>Recipient / Entity</th>
                  <th scope="col" className={th}>Bank Name</th>
                  <th scope="col" className={th}>Account Number</th>
                  <th scope="col" className={th}>Category</th>
                  <th scope="col" className={th}>Next split</th>
                  <th scope="col" className={`${th} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody>
                {list.length === 0 && (
                  <tr className={tr}>
                    <td colSpan={7} className="py-14 text-center">
                      <p className="text-lg text-ink">{unfiltered ? 'No beneficiary yet' : 'No beneficiaries match'}</p>
                      <p className="text-sm text-ink-2">{unfiltered ? 'People and businesses you pay will be displayed here.' : 'Try a different filter or search.'}</p>
                      {unfiltered && <button onClick={onCreate} className="mt-4 rounded-md bg-brand px-2 py-1 text-sm font-medium text-white hover:bg-brand-hover">Add beneficiary</button>}
                    </td>
                  </tr>
                )}
                {list.map((b) => {
                  const name = b.accountName ?? b.name ?? 'Beneficiary'
                  return (
                    <tr key={b.id} className={tr}>
                      <td className={td}><RowBox /></td>
                      <td className={td}>{name}{b.status === 'paused' && <span className="ml-2 rounded-[20px] bg-panel px-1.5 py-1 text-xs font-medium text-ink-2">Paused</span>}</td>
                      <td className={td}>{b.bankName}</td>
                      <td className={td}>{maskAccount(b.accountNumber)}</td>
                      <td className={td}>{b.category?.name ? <Chip>{b.category.name}</Chip> : '-'}</td>
                      <td className={`${td} font-medium`}>{nextSplit(b)}</td>
                      <td className={td}>
                        <div className="flex items-center justify-end gap-3">
                          <RowAction label={`View ${name}`} onClick={() => navigate(`/destinations/beneficiaries/${b.id}`)}><Icon name="eye-linear" size={18} /></RowAction>
                          <RowAction label={`Edit ${name}`} onClick={() => setEditing(b)}><Icon name="edit" size={18} /></RowAction>
                          <RowAction label={`Delete ${name}`} onClick={() => setDeleting(b)}><Icon name="trash" size={18} /></RowAction>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </TableCard>
      <BeneficiaryEditModal beneficiary={editing} onClose={() => setEditing(null)} />
      <Modal
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        size="sm"
        title="Delete beneficiary?"
        description={`${deleting?.accountName ?? deleting?.name ?? 'This beneficiary'} and its split rule will be deleted. Past transfers stay in your history.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="danger" loading={del.isPending} onClick={() => deleting && del.mutate(deleting, { onSuccess: () => { toast.success('Beneficiary deleted'); setDeleting(null) }, onError: (e) => toast.error(errorMessage(e)) })}>Delete</Button>
          </>
        }
      />
    </>
  )
}

function RowAction({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="grid size-7 place-items-center rounded-md hover:bg-panel">
      <span aria-hidden className="flex">{children}</span>
    </button>
  )
}
