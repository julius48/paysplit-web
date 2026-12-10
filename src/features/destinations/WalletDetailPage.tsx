import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeftRight, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { MONEY_KEYS, useApiMutation, useWallet, useWalletTransactions } from '../../api/hooks'
import type { Wallet } from '../../api/types'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Input } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { EmptyState, QueryState, SkeletonRows } from '../../components/ui/States'
import { api } from '../../lib/api'
import { formatMoney, parseMoneyToKobo } from '../../lib/money'
import { useKycGate } from '../kyc/useKycGate'
import { TransactionList } from '../transactions/TransactionList'
import { LinkedRule } from './LinkedRule'
import { WalletFormModal } from './WalletFormModal'
import { WalletIcon } from './walletStyle'

export function WalletDetailPage() {
  const { id = '' } = useParams()
  const q = useWallet(id)
  const tx = useWalletTransactions(id)
  const [editOpen, setEditOpen] = useState(false)
  const [moveOpen, setMoveOpen] = useState(false)
  const [delOpen, setDelOpen] = useState(false)
  const navigate = useNavigate()
  const gate = useKycGate()
  const del = useApiMutation(() => api(`/wallets/${id}`, { method: 'DELETE' }), MONEY_KEYS)

  return (
    <QueryState query={q} loading={<SkeletonRows rows={5} />}>
      {(w) => {
        const bal = w.availableBalance ?? w.balance ?? 0
        const pct = w.targetAmount ? Math.min(100, Math.round((bal / w.targetAmount) * 100)) : null
        return (
          <>
            <PageHeader
              title={w.name}
              crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Destination', to: '/destinations' }, { label: w.name }]}
              actions={
                <>
                  <Button variant="secondary" onClick={() => setEditOpen(true)}><Pencil className="size-4" aria-hidden /> Edit</Button>
                  <Button variant="secondary" onClick={() => setDelOpen(true)}><Trash2 className="size-4" aria-hidden /> Delete</Button>
                  <Button onClick={() => setMoveOpen(true)} disabled={!gate.approved || bal <= 0} title={!gate.approved ? 'Complete KYC to move money' : bal <= 0 ? 'This wallet is empty' : undefined}>
                    <ArrowLeftRight className="size-4" aria-hidden /> Move to Salary Account
                  </Button>
                </>
              }
            />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
              <div className="flex flex-col gap-6">
                <Card className="p-6">
                  <div className="flex items-center gap-4">
                    <WalletIcon color={w.accentColor} size="lg" />
                    <div><p className="text-sm text-ink-2">{w.category?.name}</p><p className="text-sm text-ink-2">Available balance</p></div>
                  </div>
                  <p className="mt-4 text-4xl font-semibold">{formatMoney(bal)}</p>
                  {pct !== null && (
                    <div className="mt-4">
                      <div className="h-2.5 overflow-hidden rounded-full bg-canvas" role="progressbar" aria-label="Target progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                        <div className="h-full rounded-full bg-brand-accent" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-2 text-sm text-ink-2">{pct}% of your {formatMoney(w.targetAmount)} goal. Targets don’t lock your money.</p>
                    </div>
                  )}
                  <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-4">
                    <div><dt className="text-sm text-ink-2">Total allocated</dt><dd className="text-lg font-semibold">{formatMoney(w.totalAllocated)}</dd></div>
                    <div><dt className="text-sm text-ink-2">Moved back</dt><dd className="text-lg font-semibold">{formatMoney(w.totalMovedBack)}</dd></div>
                  </dl>
                </Card>
                <Card className="overflow-hidden">
                  <CardHeader title="Wallet activity" />
                  <QueryState query={tx} isEmpty={(d) => d.length === 0} empty={<EmptyState title="No activity yet" description="Allocations from your salary will show here." />}>
                    {(items) => <TransactionList items={items} caption={`${w.name} activity`} />}
                  </QueryState>
                </Card>
              </div>
              <LinkedRule rule={w.rule ?? w.splitRule} createHref={`/split-rules?create=1&walletId=${w.id}`} />
            </div>
            <WalletFormModal open={editOpen} onOpenChange={setEditOpen} wallet={w} />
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
      }}
    </QueryState>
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
    <Modal open={open} onOpenChange={close} title={confirming ? 'Confirm move' : 'Move to Salary Account'} description={confirming ? undefined : `Available: ${formatMoney(bal)}`}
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
