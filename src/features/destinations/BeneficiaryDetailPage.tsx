import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useBeneficiary } from '../../api/hooks'
import type { Transaction } from '../../api/types'
import { Icon } from '../../components/ui/Icon'
import { MetricCard } from '../../components/ui/MetricCard'
import { DetailTitle, PageBody, PageHeader } from '../../components/ui/PageHeader'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { TableCard } from '../../components/ui/Table'
import { api } from '../../lib/api'
import { toPage } from '../../lib/list'
import { formatMoney } from '../../lib/money'
import { TransactionList } from '../transactions/TransactionList'
import { TransactionReceiptModal } from '../transactions/TransactionReceiptModal'
import { LinkedRule } from './LinkedRule'

/** Figma "Beneficiary detail": totals, linked rule and account card on the left; transfer history on the right. */
export function BeneficiaryDetailPage() {
  const { id = '' } = useParams()
  const q = useBeneficiary(id)
  const tx = useQuery({ queryKey: ['beneficiary', id, 'tx'], queryFn: () => api<unknown>(`/beneficiaries/${id}/transactions`, { query: { limit: 10 } }).then((r) => toPage<Transaction>(r).items) })
  const [receipt, setReceipt] = useState<string | null>(null)

  const name = q.data?.accountName ?? q.data?.name ?? 'Beneficiary'
  const header = <PageHeader title="Destinations" crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Destinations', to: '/destinations?tab=beneficiaries' }, { label: name }]} />

  if (q.isPending) return <>{header}<PageBody><div className="flex flex-col gap-4 p-4" role="status" aria-label="Loading beneficiary"><Skeleton className="h-10 w-60" /><Skeleton className="h-[400px]" /></div></PageBody></>
  if (q.isError) return <>{header}<PageBody><ErrorState error={q.error} onRetry={() => q.refetch()} /></PageBody></>
  const b = q.data

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(b.accountNumber ?? '')
      toast.success('Account number copied')
    } catch {
      toast.error('Could not copy. Select the number and copy it manually.')
    }
  }

  return (
    <>
      {header}
      <PageBody className="flex flex-col gap-4">
        <DetailTitle title={name} back="/destinations?tab=beneficiaries" backLabel="Beneficiaries" />
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
          <div className="flex w-full shrink-0 flex-col gap-2.5 lg:w-[420px]">
            <div className="flex flex-col gap-4 rounded-3xl border border-line bg-panel p-2">
              <MetricCard title="Total Allocated" value={formatMoney(b.totalAllocated ?? 0)}>Cumulative salary split</MetricCard>
              <LinkedRule destinationId={b.id} layout="stack" rule={b.rule ?? b.splitRule} createHref={`/split-rules?create=1&beneficiaryId=${b.id}`} />
            </div>
            <dl className="flex flex-col gap-4 rounded-[20px] border border-line bg-white p-4 text-ink">
              <div>
                <div className="flex items-center justify-between">
                  <dt className="text-sm text-ink-2">Account Number:</dt>
                  <button onClick={copy} className="rounded-md p-0.5 hover:bg-panel" aria-label="Copy account number"><Icon name="copy-black" size={24} /></button>
                </div>
                <dd className="font-['DM_Sans'] text-[36px] leading-tight font-medium text-black sm:text-[40px]">{b.accountNumber}</dd>
              </div>
              <Item label="Account Name:" value={name} />
              <Item label="Bank Name:" value={b.bankName} />
              <Item label="Category" value={b.category?.name} />
              <Item label="Narration:" value={b.narration ?? undefined} />
              {b.status === 'paused' && <Item label="Status" value="Paused: split rules skip this beneficiary" />}
            </dl>
          </div>

          <TableCard title="Transfer History" className="min-w-0 flex-1">
            {tx.isPending ? (
              <div className="flex flex-col gap-2 p-4" role="status" aria-label="Loading transfers">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>
            ) : tx.isError ? (
              <ErrorState error={tx.error} onRetry={() => tx.refetch()} />
            ) : (
              <TransactionList
                items={tx.data}
                caption={`Transfers to ${name}`}
                action="export"
                onOpen={(t) => setReceipt(t.id)}
                empty={<><p className="text-lg text-ink">No transfers yet</p><p className="text-sm text-ink-2">Transfers made by your split rules will be displayed here.</p></>}
              />
            )}
          </TableCard>
        </div>
      </PageBody>
      <TransactionReceiptModal id={receipt} onClose={() => setReceipt(null)} />
    </>
  )
}

function Item({ label, value }: { label: string; value?: string }) {
  if (!value) return null
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="text-lg leading-snug text-black">{value}</dd>
    </div>
  )
}
