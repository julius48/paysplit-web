import clsx from 'clsx'
import { Printer } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { useTransaction } from '../../api/hooks'
import { StatusBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { PageHeader } from '../../components/ui/PageHeader'
import { QueryState, SkeletonRows } from '../../components/ui/States'
import { formatDateTime, titleCase } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import { txAmount, txDate, txDestination, txSource, txTitle } from './txView'

/** Transaction details / receipt. "Download receipt" uses the browser's print-to-PDF with a print stylesheet. */
export function TransactionDetailPage() {
  const { id = '' } = useParams()
  const q = useTransaction(id)
  return (
    <>
      <div className="print:hidden">
        <PageHeader title="Transaction details" crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Transactions', to: '/transactions' }, { label: 'Receipt' }]} />
      </div>
      <QueryState query={q} loading={<Card><SkeletonRows rows={6} /></Card>}>
        {(t) => {
          const amt = txAmount(t) ?? 0
          const ok = /success|completed/i.test(t.status ?? '')
          const uncertain = /pending|processing|retrying/i.test(t.status ?? '')
          return (
            <Card className="mx-auto max-w-2xl p-6 sm:p-8 print:border-0">
              <div className="flex flex-col items-center gap-2 border-b border-dashed border-line pb-6 text-center">
                <p className="text-sm text-muted">{txTitle(t)}</p>
                <p className={clsx('text-4xl font-semibold', amt < 0 ? 'text-danger' : 'text-success')}>{formatMoney(amt, t.currency, { signed: true })}</p>
                <StatusBadge status={t.status} />
                {uncertain && <p className="text-sm text-warning">This transaction is still being confirmed by the payment provider. We’ll update it automatically.</p>}
                {t.failureReason && <p className="text-sm text-danger">Reason: {t.failureReason}</p>}
              </div>
              <dl className="divide-y divide-line">
                <Row label="Reference" value={t.reference} mono />
                <Row label="Type" value={titleCase(t.type)} />
                <Row label="Date & time" value={formatDateTime(txDate(t))} />
                <Row label="From" value={txSource(t)} />
                <Row label="To" value={txDestination(t)} />
                <Row label="Split rule" value={t.ruleName ?? undefined} />
                <Row label="Fee" value={t.fee !== undefined ? formatMoney(t.fee, t.currency) : undefined} />
                <Row label="Provider reference" value={t.providerReference ?? undefined} mono />
                <Row label="Description" value={t.description} />
              </dl>
              <div className="mt-6 flex justify-end print:hidden">
                <Button onClick={() => window.print()} disabled={!ok} title={ok ? undefined : 'Receipts are available for successful transactions'}>
                  <Printer className="size-4" aria-hidden /> Download receipt
                </Button>
              </div>
              {!ok && <p className="mt-2 text-right text-xs text-muted print:hidden">Receipts are available once a transaction succeeds.</p>}
            </Card>
          )
        }}
      </QueryState>
    </>
  )
}

function Row({ label, value, mono }: { label: string; value?: string; mono?: boolean }) {
  if (!value) return null
  return (
    <div className="flex justify-between gap-6 py-3 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className={clsx('text-right font-medium break-all text-ink', mono && 'font-mono text-xs')}>{value}</dd>
    </div>
  )
}
