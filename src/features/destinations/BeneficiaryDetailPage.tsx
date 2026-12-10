import { Eye, EyeOff, Pause, Play, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { MONEY_KEYS, useApiMutation, useBeneficiary } from '../../api/hooks'
import { StatusBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { EmptyState, QueryState, SkeletonRows } from '../../components/ui/States'
import { useQuery } from '@tanstack/react-query'
import { api, errorMessage } from '../../lib/api'
import { formatDate, maskAccount } from '../../lib/format'
import { toPage } from '../../lib/list'
import { formatMoney } from '../../lib/money'
import type { Transaction } from '../../api/types'
import { TransactionList } from '../transactions/TransactionList'
import { LinkedRule } from './LinkedRule'

export function BeneficiaryDetailPage() {
  const { id = '' } = useParams()
  const q = useBeneficiary(id)
  const tx = useQuery({ queryKey: ['beneficiary', id, 'tx'], queryFn: () => api<unknown>(`/beneficiaries/${id}/transactions`, { query: { limit: 10 } }).then((r) => toPage<Transaction>(r).items) })
  const [showAcc, setShowAcc] = useState(false)
  const [delOpen, setDelOpen] = useState(false)
  const navigate = useNavigate()
  const toggle = useApiMutation((status: 'active' | 'paused') => api(`/beneficiaries/${id}`, { method: 'PATCH', body: { status } }), MONEY_KEYS)
  const del = useApiMutation(() => api(`/beneficiaries/${id}`, { method: 'DELETE' }), MONEY_KEYS)

  return (
    <QueryState query={q} loading={<SkeletonRows rows={5} />}>
      {(b) => {
        const name = b.accountName ?? b.name ?? 'Beneficiary'
        const paused = b.status === 'paused'
        return (
          <>
            <PageHeader
              title={name}
              crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Destination', to: '/destinations?tab=beneficiaries' }, { label: name }]}
              actions={
                <>
                  <Button variant="secondary" loading={toggle.isPending} onClick={() => toggle.mutate(paused ? 'active' : 'paused', { onSuccess: () => toast.success(paused ? 'Beneficiary resumed' : 'Beneficiary paused — splits will skip it'), onError: (e) => toast.error(errorMessage(e)) })}>
                    {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />} {paused ? 'Resume' : 'Pause'}
                  </Button>
                  <Button variant="secondary" onClick={() => setDelOpen(true)}><Trash2 className="size-4" aria-hidden /> Delete</Button>
                </>
              }
            />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
              <div className="flex flex-col gap-6">
                <Card>
                  <CardHeader title="Payment details" />
                  <dl className="divide-y divide-line px-5 pb-3 text-sm">
                    <Row label="Account name" value={name} />
                    <Row label="Bank" value={b.bankName} />
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-muted">Account number</dt>
                      <dd className="flex items-center gap-2 font-medium">
                        {showAcc ? b.accountNumber : maskAccount(b.accountNumber)}
                        <button onClick={() => setShowAcc((s) => !s)} className="rounded-lg p-1.5 text-muted hover:text-ink" aria-label={showAcc ? 'Hide account number' : 'Show account number'} aria-pressed={showAcc}>
                          {showAcc ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                        </button>
                      </dd>
                    </div>
                    <Row label="Category" value={b.category?.name} />
                    <Row label="Narration" value={b.narration ?? undefined} />
                    <Row label="Total sent" value={formatMoney(b.totalAllocated)} />
                    <Row label="Date added" value={formatDate(b.createdAt)} />
                    <div className="flex items-center justify-between py-3"><dt className="text-muted">Status</dt><dd><StatusBadge status={b.status ?? 'active'} /></dd></div>
                  </dl>
                </Card>
                <Card className="overflow-hidden">
                  <CardHeader title="Transfer history" />
                  <QueryState query={tx} isEmpty={(d) => d.length === 0} empty={<EmptyState title="No transfers yet" description="Transfers made by your split rules will appear here." />}>
                    {(items) => <TransactionList items={items} caption={`Transfers to ${name}`} />}
                  </QueryState>
                </Card>
              </div>
              <LinkedRule rule={b.rule ?? b.splitRule} createHref={`/split-rules?create=1&beneficiaryId=${b.id}`} />
            </div>
            <Modal open={delOpen} onOpenChange={setDelOpen} size="sm" title="Delete beneficiary?" description="Its split rule will be deleted too. Past transfers stay in your history."
              footer={<><Button variant="secondary" onClick={() => setDelOpen(false)}>Cancel</Button><Button variant="danger" loading={del.isPending} onClick={() => del.mutate(undefined, { onSuccess: () => { toast.success('Beneficiary deleted'); navigate('/destinations?tab=beneficiaries') }, onError: (e) => toast.error(errorMessage(e)) })}>Delete</Button></>} />
          </>
        )
      }}
    </QueryState>
  )
}

function Row({ label, value }: { label: string; value?: string }) {
  return <div className="flex justify-between gap-4 py-3"><dt className="text-muted">{label}</dt><dd className="text-right font-medium">{value || '—'}</dd></div>
}
