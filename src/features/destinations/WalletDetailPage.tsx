import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { MONEY_KEYS, useApiMutation, useWallet, useWalletTransactions } from '../../api/hooks'
import type { Wallet } from '../../api/types'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { Icon } from '../../components/ui/Icon'
import { MetricCard } from '../../components/ui/MetricCard'
import { Modal } from '../../components/ui/Modal'
import { DetailTitle, PageBody, PageHeader } from '../../components/ui/PageHeader'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { FilterTabs, SearchField, TableCard } from '../../components/ui/Table'
import { api } from '../../lib/api'
import { formatMoney, parseMoneyToKobo } from '../../lib/money'
import { useKycGate } from '../kyc/useKycGate'
import { TransactionList } from '../transactions/TransactionList'
import { isOut, txTitle } from '../transactions/txView'
import { LinkedRule } from './LinkedRule'
import { WalletFormModal } from './WalletFormModal'
import { WalletProgress } from './walletStyle'

export function WalletDetailPage() {
  const { id = '' } = useParams()
  const q = useWallet(id)
  const tx = useWalletTransactions(id)
  const [editOpen, setEditOpen] = useState(false)
  const [moveOpen, setMoveOpen] = useState(false)
  const [delOpen, setDelOpen] = useState(false)
  const [filter, setFilter] = useState<'all' | 'allocated' | 'moved'>('all')
  const [search, setSearch] = useState('')
  const navigate = useNavigate()
  const gate = useKycGate()
  const del = useApiMutation(() => api(`/wallets/${id}`, { method: 'DELETE' }), MONEY_KEYS)

  const name = q.data?.name ?? 'Wallet'
  const header = <PageHeader title="Destinations" crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Destinations', to: '/destinations' }, { label: name }]} />

  if (q.isPending) return <>{header}<PageBody><div className="flex flex-col gap-4 p-4" role="status" aria-label="Loading wallet"><Skeleton className="h-10 w-60" /><Skeleton className="h-[168px]" /><Skeleton className="h-40" /></div></PageBody></>
  if (q.isError) return <>{header}<PageBody><ErrorState error={q.error} onRetry={() => q.refetch()} /></PageBody></>

  const w = q.data
  const bal = w.availableBalance ?? w.balance ?? 0
  const pct = w.targetAmount ? Math.min(100, Math.round((bal / w.targetAmount) * 100)) : null
  const needle = search.trim().toLowerCase()
  const items = (tx.data ?? [])
    .filter((t) => (filter === 'all' ? true : filter === 'moved' ? isOut(t) : !isOut(t)))
    .filter((t) => !needle || [txTitle(t), t.reference, t.description].some((v) => v?.toLowerCase().includes(needle)))

  return (
    <>
      {header}
      <PageBody className="flex flex-col gap-4">
        <DetailTitle
          title={w.name}
          back="/destinations"
          backLabel="Destinations"
          actions={
            <>
              <button onClick={() => setEditOpen(true)} className="flex h-[37px] items-center gap-2 rounded-lg px-3.5 font-['DM_Sans'] text-sm font-medium text-black hover:bg-panel">
                <Icon name="edit-2" size={16} /> Edit Wallet
              </button>
              <button
                onClick={() => setMoveOpen(true)}
                disabled={!gate.approved || bal <= 0}
                title={!gate.approved ? 'Complete KYC to move money' : bal <= 0 ? 'This wallet is empty' : 'Move money to your salary account'}
                className="flex h-[37px] items-center gap-2 rounded-lg bg-brand px-3.5 text-sm text-white hover:bg-brand-hover disabled:opacity-50"
              >
                <Icon name="move" size={16} /> Move
              </button>
            </>
          }
        />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard title="Available Balance" value={formatMoney(bal)}>Available in wallet</MetricCard>
          <MetricCard title="Total Allocated" value={formatMoney(w.totalAllocated ?? 0)}>Cumulative salary split</MetricCard>
          <MetricCard title="Total Moved back" value={formatMoney(w.totalMovedBack ?? 0)}>Transferred to main salary</MetricCard>
          <div className="flex h-[168px] min-w-0 flex-col justify-between rounded-[20px] bg-gradient-to-b from-brand-soft to-transparent p-5">
            <p className="text-base text-ink">Goal Progress Target</p>
            {pct !== null ? (
              <div>
                <div className="flex justify-between text-xs"><span className="font-medium text-[#696969]">Target: {formatMoney(w.targetAmount)}</span><span className="font-semibold text-black">{pct}%</span></div>
                <WalletProgress pct={pct} label={`${w.name}: ${pct}% of target`} />
              </div>
            ) : <p className="pb-4 text-sm text-ink-2">No target set for this wallet.</p>}
          </div>
        </div>

        <LinkedRule destinationId={w.id} rule={w.rule ?? w.splitRule} createHref={`/split-rules?create=1&walletId=${w.id}`} />

        <TableCard
          title="Wallet Transaction History"
          tools={
            <>
              <SearchField value={search} onChange={setSearch} label="Search wallet transactions" />
              <FilterTabs label="Filter wallet transactions" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'allocated', label: 'Allocated' }, { value: 'moved', label: 'Moved' }]} />
            </>
          }
          footer={items.length ? <span>Showing {items.length} of {tx.data?.length ?? items.length} activity entries</span> : undefined}
        >
          {tx.isPending ? (
            <div className="flex flex-col gap-2 p-4" role="status" aria-label="Loading wallet activity">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : tx.isError ? (
            <ErrorState error={tx.error} onRetry={() => tx.refetch()} />
          ) : (
            <TransactionList
              items={items}
              caption={`${w.name} activity`}
              empty={<><p className="text-lg text-ink">No activity yet</p><p className="text-sm text-ink-2">Allocations from your salary will be displayed here.</p></>}
            />
          )}
        </TableCard>
      </PageBody>
      <WalletFormModal open={editOpen} onOpenChange={setEditOpen} wallet={w} onDelete={() => { setEditOpen(false); setDelOpen(true) }} />
      <MoveModal wallet={w} open={moveOpen} onOpenChange={setMoveOpen} />
      <Modal
        open={delOpen}
        onOpenChange={setDelOpen}
        size="sm"
        title="Delete this wallet?"
        description={bal > 0 ? `This wallet still holds ${formatMoney(bal)}. Move the money to your salary account before deleting it.` : 'Its split rule will be deleted too. Past transactions are kept.'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDelOpen(false)}>Cancel</Button>
            <Button variant="danger" disabled={bal > 0} loading={del.isPending} onClick={() => del.mutate(undefined, { onSuccess: () => { toast.success('Wallet deleted'); navigate('/destinations') }, onError: (e) => toast.error((e as Error).message) })}>Delete wallet</Button>
          </>
        }
      />
    </>
  )
}

function MoveModal({ wallet, open, onOpenChange }: { wallet: Wallet; open: boolean; onOpenChange: (o: boolean) => void }) {
  const bal = wallet.availableBalance ?? wallet.balance ?? 0
  const schema = z.object({ amount: z.string().refine((v) => { const k = parseMoneyToKobo(v); return k !== null && k > 0 }, 'Enter an amount greater than ₦0').refine((v) => (parseMoneyToKobo(v) ?? 0) <= bal, `You can move up to ${formatMoney(bal)}`) })
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<{ amount: string }>({ resolver: zodResolver(schema), defaultValues: { amount: '' } })
  const [confirming, setConfirming] = useState(false)
  const move = useApiMutation((kobo: number) => api(`/wallets/${wallet.id}/move`, { method: 'POST', body: { amount: kobo } }), MONEY_KEYS)
  const kobo = parseMoneyToKobo(watch('amount') ?? '') ?? 0
  const close = (o: boolean) => { onOpenChange(o); if (!o) { reset(); setConfirming(false); move.reset() } }

  return (
    <Modal open={open} onOpenChange={close} decorated title={confirming ? 'Confirm move' : 'Move to Salary Account'} description={confirming ? undefined : `Available: ${formatMoney(bal)}`}
      footer={confirming ? (
        <>
          <Button variant="secondary" onClick={() => setConfirming(false)}>Back</Button>
          <Button loading={move.isPending} onClick={() => move.mutate(kobo, { onSuccess: () => { toast.success('Money moved to your salary account'); close(false) } })}>Confirm move</Button>
        </>
      ) : (
        <>
          <Button variant="secondary" onClick={() => close(false)}>Cancel</Button>
          <Button type="submit" form="move-form">Continue</Button>
        </>
      )}
    >
      {confirming ? (
        <dl className="divide-y divide-line rounded-2xl border border-line text-sm">
          <div className="flex justify-between px-4 py-3"><dt className="text-muted">From</dt><dd className="font-medium">{wallet.name}</dd></div>
          <div className="flex justify-between px-4 py-3"><dt className="text-muted">To</dt><dd className="font-medium">Your salary account</dd></div>
          <div className="flex justify-between px-4 py-3"><dt className="text-muted">Amount</dt><dd className="font-medium">{formatMoney(kobo)}</dd></div>
          <div className="flex justify-between px-4 py-3"><dt className="text-muted">Fee</dt><dd className="font-medium">{formatMoney(0)}</dd></div>
          <FormError error={move.error} />
        </dl>
      ) : (
        <form id="move-form" noValidate onSubmit={handleSubmit(() => setConfirming(true))}>
          <Input label="Amount" inputMode="decimal" prefix="₦" error={errors.amount?.message} {...register('amount')} />
        </form>
      )}
    </Modal>
  )
}
