import clsx from 'clsx'
import { ArrowDownLeft, ArrowUpRight, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Transaction } from '../../api/types'
import { Badge, StatusBadge } from '../../components/ui/Badge'
import { formatDate } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import { txAmount, txCategory, txDate, txTitle } from './txView'

/** Table on wide screens, stacked list on phones (PRD 11.3). Rows link to the detail/receipt. */
export function TransactionList({ items, caption }: { items: Transaction[]; caption: string }) {
  return (
    <>
      <table className="hidden w-full text-left text-sm md:table">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            <th scope="col" className="px-5 py-3 font-medium">Destination / Rule</th>
            <th scope="col" className="px-3 py-3 font-medium">Category</th>
            <th scope="col" className="px-3 py-3 font-medium">Date</th>
            <th scope="col" className="px-3 py-3 font-medium">Status</th>
            <th scope="col" className="px-3 py-3 text-right font-medium">Amount</th>
            <th scope="col" className="w-12 px-3 py-3"><span className="sr-only">Details</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map((t) => {
            const amt = txAmount(t) ?? 0
            return (
              <tr key={t.id} className="border-b border-line last:border-0 hover:bg-canvas/60">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <DirectionIcon negative={amt < 0} />
                    <div>
                      <p className="font-medium text-ink">{txTitle(t)}</p>
                      {t.reference && <p className="text-xs text-muted">{t.reference}</p>}
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3"><Badge>{txCategory(t) || '—'}</Badge></td>
                <td className="px-3 py-3 whitespace-nowrap text-ink-2">{formatDate(txDate(t))}</td>
                <td className="px-3 py-3"><StatusBadge status={t.status} /></td>
                <td className={clsx('px-3 py-3 text-right font-medium whitespace-nowrap', amt < 0 ? 'text-danger' : 'text-success')}>{formatMoney(amt, t.currency, { signed: true })}</td>
                <td className="px-3 py-3">
                  <Link to={`/transactions/${t.id}`} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-white hover:text-ink" aria-label={`View details for ${txTitle(t)}, ${formatDate(txDate(t))}`}>
                    <ChevronRight className="size-4" aria-hidden />
                  </Link>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <ul className="divide-y divide-line md:hidden" aria-label={caption}>
        {items.map((t) => {
          const amt = txAmount(t) ?? 0
          return (
            <li key={t.id}>
              <Link to={`/transactions/${t.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas">
                <DirectionIcon negative={amt < 0} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{txTitle(t)}</p>
                  <p className="text-xs text-muted">{formatDate(txDate(t))} · {txCategory(t)}</p>
                </div>
                <div className="text-right">
                  <p className={clsx('text-sm font-medium', amt < 0 ? 'text-danger' : 'text-success')}>{formatMoney(amt, t.currency, { signed: true })}</p>
                  <StatusBadge status={t.status} />
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function DirectionIcon({ negative }: { negative: boolean }) {
  const Icon = negative ? ArrowUpRight : ArrowDownLeft
  return (
    <span className={clsx('grid size-8 shrink-0 place-items-center rounded-full', negative ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success')}>
      <Icon className="size-4" aria-hidden />
      <span className="sr-only">{negative ? 'Money out' : 'Money in'}</span>
    </span>
  )
}
