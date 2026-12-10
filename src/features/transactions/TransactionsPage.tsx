import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTransactions, type TxFilters } from '../../api/hooks'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { PageBody, PageHeader } from '../../components/ui/PageHeader'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { FilterTabs, Pagination, SearchField, TableCard } from '../../components/ui/Table'
import { TransactionList } from './TransactionList'
import { TransactionReceiptModal } from './TransactionReceiptModal'
import { useExportCsv } from './useExportCsv'

const LIMIT = 10

/**
 * Figma "Transactions": Transaction & Splits History with search, type filter and pagination.
 * Filters live in the URL so a view can be bookmarked and survives refresh; /transactions/:id opens the receipt.
 */
export function TransactionsPage() {
  const [params, setParams] = useSearchParams()
  const { id } = useParams()
  const navigate = useNavigate()
  const filters: TxFilters = {
    type: (params.get('type') as TxFilters['type']) ?? 'all',
    status: params.get('status') ?? '',
    search: params.get('search') ?? '',
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
    page: Number(params.get('page') ?? 1),
    limit: LIMIT,
  }
  const set = (patch: Partial<Record<keyof TxFilters, string | number>>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (v === '' || v === undefined || v === 'all') next.delete(k)
      else next.set(k, String(v))
    }
    if (!('page' in patch)) next.delete('page')
    setParams(next, { replace: true })
  }

  // Debounce free-text search so we don't fire a request per keystroke.
  const [search, setSearch] = useState(filters.search ?? '')
  useEffect(() => {
    const t = setTimeout(() => search !== (filters.search ?? '') && set({ search }), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  // The nav search button lands here with ?focus=search.
  const searchRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (params.get('focus') === 'search') {
      searchRef.current?.focus()
      const next = new URLSearchParams(params)
      next.delete('focus')
      setParams(next, { replace: true })
    }
  }, [params, setParams])

  const q = useTransactions(filters)
  const exportCsv = useExportCsv()
  const { page = 1, limit = LIMIT, ...exportFilters } = filters
  const items = q.data?.items ?? []
  const total = q.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / limit))
  const hasFilters = !!(filters.search || filters.status || filters.from || filters.to || filters.type !== 'all')
  const qs = params.toString()

  return (
    <>
      <PageHeader
        title="Transactions"
        crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Transactions' }]}
        actions={
          <Button size="md" onClick={() => exportCsv.mutate(exportFilters)} loading={exportCsv.isPending}>
            <Icon name="export" size={16} /> Export Statement CSV
          </Button>
        }
      />
      <PageBody>
        <TableCard
          title="Transaction & Splits History"
          tools={
            <>
              <SearchField value={search} onChange={setSearch} label="Search transactions" inputRef={searchRef} />
              <FilterTabs label="Transaction type" value={filters.type ?? 'all'} onChange={(v) => set({ type: v })} options={[{ value: 'all', label: 'All' }, { value: 'wallet', label: 'Wallet' }, { value: 'beneficiary', label: 'Beneficiary' }]} />
            </>
          }
          footer={
            items.length ? (
              <>
                <span>Showing {items.length} of {total.toLocaleString('en-US')} activity entries</span>
                <Pagination page={page} totalPages={pages} onPage={(p) => set({ page: p })} />
              </>
            ) : undefined
          }
        >
          <div aria-busy={q.isFetching} aria-live="polite">
            {q.isPending ? (
              <div className="flex flex-col gap-2 p-4" role="status" aria-label="Loading transactions">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>
            ) : q.isError ? (
              <ErrorState error={q.error} onRetry={() => q.refetch()} />
            ) : (
              <TransactionList
                items={items}
                caption="Transactions"
                onOpen={(t) => navigate({ pathname: `/transactions/${t.id}`, search: qs })}
                empty={
                  <>
                    <p className="text-lg text-ink">{hasFilters ? 'No transactions found' : 'No activity yet'}</p>
                    <p className="text-sm text-ink-2">{hasFilters ? 'Try clearing your search or filter.' : 'Activities will be displayed here.'}</p>
                  </>
                }
              />
            )}
          </div>
        </TableCard>
      </PageBody>
      <TransactionReceiptModal id={id ?? null} onClose={() => navigate({ pathname: '/transactions', search: qs })} />
    </>
  )
}
