import { Download, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTransactions, type TxFilters } from '../../api/hooks'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input, Select } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/PageHeader'
import { Segmented } from '../../components/ui/Segmented'
import { EmptyState, QueryState } from '../../components/ui/States'
import { TransactionList } from './TransactionList'
import { useExportCsv } from './useExportCsv'

const LIMIT = 10

/** Filters live in the URL so a filtered view can be bookmarked, shared and survives refresh. */
export function TransactionsPage() {
  const [params, setParams] = useSearchParams()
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

  const q = useTransactions(filters)
  const exportCsv = useExportCsv()
  const { page = 1, limit = LIMIT, ...exportFilters } = filters
  const dateError = filters.from && filters.to && filters.from > filters.to ? 'The start date must be before the end date' : undefined

  return (
    <>
      <PageHeader
        title="Transactions"
        crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Transactions' }]}
        actions={<Button variant="secondary" onClick={() => exportCsv.mutate(exportFilters)} loading={exportCsv.isPending}><Download className="size-4" aria-hidden /> Export Statement CSV</Button>}
      />
      <Card className="overflow-hidden">
        <div className="grid gap-4 border-b border-line p-5 lg:grid-cols-[auto_1fr] lg:items-end">
          <Segmented label="Transaction type" value={filters.type ?? 'all'} onChange={(v) => set({ type: v })} options={[{ value: 'all', label: 'All' }, { value: 'salary', label: 'Salary' }, { value: 'wallet', label: 'Wallet' }, { value: 'beneficiary', label: 'Beneficiary' }]} />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Input label="Search" placeholder="Description or reference" prefix={<Search className="size-4" />} value={search} onChange={(e) => setSearch(e.target.value)} type="search" />
            <Select label="Status" value={filters.status} onChange={(e) => set({ status: e.target.value })}>
              <option value="">Any status</option>
              <option value="success">Success</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="reversed">Reversed</option>
            </Select>
            <Input label="From" type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => set({ from: e.target.value })} />
            <Input label="To" type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => set({ to: e.target.value })} error={dateError} />
          </div>
        </div>
        <div aria-busy={q.isFetching} aria-live="polite">
          <QueryState query={q} isEmpty={(d) => d.items.length === 0} empty={<EmptyState title="No transactions found" description={filters.search || filters.status || filters.from ? 'Try clearing some filters.' : 'Transactions appear here once your salary arrives and splits run.'} />}>
            {(d) => {
              const pages = Math.max(1, Math.ceil(d.total / limit))
              return (
                <>
                  <TransactionList items={d.items} caption="Transactions" />
                  <nav aria-label="Pagination" className="flex items-center justify-between border-t border-line px-5 py-3 text-sm">
                    <span className="text-muted">Page {page} of {pages} · {d.total} total</span>
                    <div className="flex gap-2">
                      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => set({ page: page - 1 })}>Previous</Button>
                      <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => set({ page: page + 1 })}>Next</Button>
                    </div>
                  </nav>
                </>
              )
            }}
          </QueryState>
        </div>
      </Card>
    </>
  )
}
