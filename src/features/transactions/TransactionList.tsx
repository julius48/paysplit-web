import clsx from 'clsx'
import { useNavigate } from 'react-router-dom'
import type { Transaction } from '../../api/types'
import { Chip, StatusBadge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import { MaskIcon } from '../../components/ui/MaskIcon'
import { RowBox, td, th, tr } from '../../components/ui/Table'
import { formatDate, formatDateBar } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import { KIND_TEXT, txAmount, txCategory, txDate, txKind, txTitle } from './txView'

/**
 * Figma transactions table. `compact` is the dashboard version (Destination / Rule first, date only);
 * the full version adds the reference and time. Phones get a stacked list.
 * Rows open the receipt; the chevron is the keyboard-focusable link.
 */
export function TransactionList({ items, caption, compact, onOpen, action = 'chevron', empty }: { items: Transaction[]; caption: string; compact?: boolean; onOpen?: (t: Transaction) => void; action?: 'chevron' | 'export'; empty?: React.ReactNode }) {
  const navigate = useNavigate()
  const open = (t: Transaction) => (onOpen ? onOpen(t) : navigate(`/transactions/${t.id}`))
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col" className={clsx(th, 'w-[42px]')}><RowBox /></th>
              {!compact && <th scope="col" className={th}>Reference</th>}
              <th scope="col" className={th}>{compact ? 'Destination / Rule' : 'Destination'}</th>
              <th scope="col" className={th}>Category</th>
              <th scope="col" className={th}>Date</th>
              <th scope="col" className={th}>Status</th>
              <th scope="col" className={th}>Amount</th>
              <th scope="col" className={clsx(th, 'w-12')}><span className="sr-only">Details</span></th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && empty && (
              <tr className={tr}><td colSpan={compact ? 7 : 8} className="py-14 text-center">{empty}</td></tr>
            )}
            {items.map((t) => {
              const kind = txKind(t)
              const amt = txAmount(t) ?? 0
              return (
                <tr key={t.id} className={clsx(tr, 'cursor-pointer hover:bg-panel/60')} onClick={() => open(t)}>
                  <td className={td}><RowBox /></td>
                  {!compact && <td className={td}>{t.reference ?? '—'}</td>}
                  <td className={td}>
                    <span className="flex items-center gap-3.5">
                      <KindIcon kind={kind} />
                      <span className="max-w-[240px] truncate">{txTitle(t)}</span>
                    </span>
                  </td>
                  <td className={td}><Chip>{txCategory(t) || 'Other'}</Chip></td>
                  <td className={td}>{compact ? formatDate(txDate(t)) : formatDateBar(txDate(t))}</td>
                  <td className={td}><StatusBadge status={t.status} /></td>
                  <td className={clsx(td, 'font-medium', KIND_TEXT[kind])}>{formatMoney(amt, t.currency, { signed: true })}</td>
                  <td className={clsx(td, 'pr-3.5 text-right')}>
                    <button
                      onClick={(e) => { e.stopPropagation(); open(t) }}
                      className="grid size-8 place-items-center rounded-lg hover:bg-panel"
                      aria-label={`${action === 'export' ? 'Download receipt for' : 'View details for'} ${txTitle(t)}, ${formatDate(txDate(t))}`}
                    >
                      <Icon name={action === 'export' ? 'export-row' : 'arrow-right'} size={18} />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line md:hidden" aria-label={caption}>
        {items.length === 0 && empty && <li className="px-4 py-10 text-center">{empty}</li>}
        {items.map((t) => {
          const kind = txKind(t)
          const amt = txAmount(t) ?? 0
          return (
            <li key={t.id}>
              <button onClick={() => open(t)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-panel">
                <KindIcon kind={kind} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink">{txTitle(t)}</span>
                  <span className="block text-xs text-ink-2">{formatDate(txDate(t))} · {txCategory(t)}</span>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <span className={clsx('text-sm font-medium', KIND_TEXT[kind])}>{formatMoney(amt, t.currency, { signed: true })}</span>
                  <StatusBadge status={t.status} />
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

/** Figma "Merchant logo": 20px tinted square with the money-send icon in the row's colour. */
export function KindIcon({ kind }: { kind: ReturnType<typeof txKind> }) {
  return (
    <span className={clsx('relative grid size-5 shrink-0 place-items-center overflow-hidden rounded-[3px]', KIND_TEXT[kind])}>
      <span className="absolute inset-0 bg-current opacity-5" aria-hidden />
      <MaskIcon name="merchant" size={14} />
      <span className="sr-only">{kind === 'credit' ? 'Money in' : kind === 'wallet' ? 'To wallet' : 'To beneficiary'}</span>
    </span>
  )
}
