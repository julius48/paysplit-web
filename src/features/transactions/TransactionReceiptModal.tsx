import { useTransaction } from '../../api/hooks'
import { StatusBadge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import { Modal } from '../../components/ui/Modal'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { formatMoney } from '../../lib/money'
import { txAmount, txDate, txDestination, txKind, txTitle } from './txView'

const KIND_LABEL = { wallet: 'Wallet', beneficiary: 'Beneficiary', credit: 'Salary credit' } as const

function stamp(v?: string | null) {
  if (!v) return undefined
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return undefined
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} at ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
}

/** Figma "Transaction Details": grey body, white receipt card, Export (print / save as PDF). */
export function TransactionReceiptModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const q = useTransaction(id ?? '')
  const t = q.data
  const kind = t ? txKind(t) : 'wallet'
  const ok = /success|completed/i.test(t?.status ?? '')
  return (
    <Modal
      open={!!id}
      onOpenChange={(o) => !o && onClose()}
      size="md"
      align="left"
      bleed
      footerEnd
      title={<span className="font-['DM_Sans'] text-lg font-medium text-[#101828]">Transaction Details</span>}
      footer={
        <button
          onClick={() => window.print()}
          disabled={!ok}
          title={ok ? undefined : 'Receipts are available once a transaction succeeds'}
          className="flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 font-['DM_Sans'] text-sm font-medium text-black hover:bg-panel disabled:opacity-50"
        >
          <Icon name="export-dark" size={16} /> Export
        </button>
      }
    >
      <div className="bg-[#f6f8fc] p-6 print:bg-white">
        {q.isPending ? (
          <div className="flex flex-col gap-3 bg-white p-6" role="status" aria-label="Loading receipt">
            <Skeleton className="mx-auto h-12 w-48" />
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-5" />)}
          </div>
        ) : q.isError || !t ? (
          <div className="bg-white"><ErrorState error={q.error} onRetry={() => q.refetch()} /></div>
        ) : (
          <div className="flex flex-col gap-5 bg-white">
            <div className="flex flex-col items-center gap-[3px] border-b border-line p-6 text-center">
              <p className="font-['DM_Sans'] text-sm leading-[14px] text-[#19213d]">{kind === 'credit' ? 'Total Received Amount' : 'Total Disbursed Amount'}</p>
              <p className="font-['DM_Sans'] text-[32px] font-bold text-black sm:text-[40px]">{formatMoney(Math.abs(txAmount(t) ?? 0), t.currency)}</p>
              <StatusBadge status={t.status} />
              {/pending|processing|retrying/i.test(t.status ?? '') && <p className="mt-2 text-sm text-warning">Still being confirmed by the payment provider. This updates automatically.</p>}
              {t.failureReason && <p className="mt-2 text-sm text-danger-badge">Reason: {t.failureReason}</p>}
            </div>
            <dl className="flex flex-col gap-5 border-b border-line p-6 font-['DM_Sans'] text-sm leading-[1.5]">
              <Row label="Recipient / Destination" value={txDestination(t) ?? txTitle(t)} strong />
              <Row label="Destination Type" value={KIND_LABEL[kind]} strong />
              <Row label="Timestamp" value={stamp(txDate(t))} />
              <Row label="Settlement Reference" value={t.reference ? `Ref: ${t.reference}` : undefined} />
              {t.fee !== undefined && <Row label="Fee" value={formatMoney(t.fee, t.currency)} />}
            </dl>
          </div>
        )}
      </div>
    </Modal>
  )
}

function Row({ label, value, strong }: { label: string; value?: string; strong?: boolean }) {
  if (!value) return null
  return (
    <div className="flex items-start justify-between gap-6">
      <dt className="text-[#727272]">{label}</dt>
      <dd className={`text-right break-all text-[#121212] ${strong ? 'font-semibold' : ''}`}>{value}</dd>
    </div>
  )
}
