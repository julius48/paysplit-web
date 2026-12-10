import clsx from 'clsx'
import { useState } from 'react'
import { useCashFlow } from '../../api/hooks'
import { Skeleton } from '../../components/ui/States'
import { formatMoney } from '../../lib/money'
import { pick, pickNum, pickStr } from '../../lib/pick'

interface Point { label: string; wallets: number; beneficiaries: number }

/** Reads the undocumented /dashboard/cash-flow response into month points. */
function parse(raw: unknown): { points: Point[]; total?: number; change?: number } {
  const list = (Array.isArray(raw) ? raw : (pick(raw, 'months', 'data', 'items', 'series', 'points') as unknown[])) ?? []
  const points = (Array.isArray(list) ? list : []).map((p) => ({
    label: pickStr(p, 'label', 'month', 'period', 'date') ?? '',
    wallets: Math.abs(pickNum(p, 'wallets', 'walletAmount', 'toWallets', 'savings', 'inflow', 'allocated') ?? 0),
    beneficiaries: Math.abs(pickNum(p, 'beneficiaries', 'beneficiaryAmount', 'toBeneficiaries', 'transfers', 'outflow') ?? 0),
  }))
  return { points, total: pickNum(raw, 'total', 'totalAmount', 'salary'), change: pickNum(raw, 'changePercent', 'change', 'growth') }
}

const PLOT_H = 298
const ZERO = 148
const TICKS = [1, 0.69, 0.38, 0, -0.38, -0.69, -1]
const EMPTY_LABELS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb'].map((m) => `${m} 25`)

const compact = (kobo: number) => {
  const n = kobo / 100
  const abs = Math.abs(n)
  const s = abs >= 1e6 ? `${+(abs / 1e6).toFixed(1)}m` : abs >= 1e3 ? `${Math.round(abs / 1e3)}k` : `${Math.round(abs)}`
  return `${n < 0 ? '-' : ''}₦${s}`
}

/**
 * Figma "Salary Allocation & Split Cash Flow": wallet allocations rise above the
 * dashed zero line (blue), beneficiary payouts drop below it (black). The selected
 * month is solid and shows a tooltip. Months are keyboard-selectable; a hidden table
 * carries the same numbers for screen readers.
 */
export function CashFlowChart() {
  const q = useCashFlow()
  const { points, total, change } = parse(q.data)
  const hasData = points.some((p) => p.wallets || p.beneficiaries)
  const cols: Point[] = points.length ? points : EMPTY_LABELS.map((label) => ({ label, wallets: 0, beneficiaries: 0 }))
  const lastWithData = cols.reduce((acc, p, i) => (p.wallets || p.beneficiaries ? i : acc), -1)
  const [picked, setPicked] = useState<number | null>(null)
  const sel = picked ?? (hasData ? lastWithData : -1)
  const max = Math.max(1, ...cols.map((p) => Math.max(p.wallets, p.beneficiaries)))
  const scale = (v: number) => (v / max) * (ZERO - 20)
  const sum = total ?? cols.reduce((s, p) => s + p.wallets + p.beneficiaries, 0)

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5 px-2 pt-3.5 pb-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-[17px]">
          <h2 className="text-base text-ink">Salary Allocation &amp; Split Cash Flow</h2>
          <p className="flex items-baseline gap-2.5">
            {q.isPending ? <Skeleton className="h-9 w-40" /> : <span className="text-[32px] font-medium text-ink">{formatMoney(sum)}</span>}
            {change !== undefined && <span className={clsx('text-xs', change >= 0 ? 'text-success' : 'text-danger')}>{change >= 0 ? '+' : ''}{change}%</span>}
            {change !== undefined && <span className="text-xs text-ink-2">from last month</span>}
          </p>
        </div>
        <div className="flex items-center gap-6">
          <ul className="flex gap-[18px] text-sm text-ink" aria-label="Legend">
            <li className="flex items-center gap-2"><span className="size-[7px] rounded-full bg-brand" aria-hidden />Wallets</li>
            <li className="flex items-center gap-2"><span className="size-[7px] rounded-full bg-ink" aria-hidden />Beneficiaries</li>
          </ul>
          <span className="flex h-10 items-center gap-2 rounded-xl border border-line bg-[#faf9f6] px-4 text-sm text-ink">
            {cols.length ? `${cols[0].label} - ${cols[cols.length - 1].label}` : 'This year'}
          </span>
        </div>
      </div>

      {q.isError ? (
        <p role="alert" className="py-16 text-center text-sm text-ink-2">Cash flow is unavailable right now.</p>
      ) : (
        <div className="flex gap-4">
          <div className="relative w-[44px] shrink-0 text-right whitespace-nowrap text-[11px] text-ink-2" style={{ height: PLOT_H }} aria-hidden>
            {TICKS.map((t) => (
              <span key={t} className="absolute inset-x-0 -translate-y-1/2" style={{ top: ZERO - t * (ZERO - 20) }}>{t === 0 ? '₦0' : compact(t * max * (hasData ? 1 : 0) || t * 6500)}</span>
            ))}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <div className="relative border-b border-l border-line" style={{ height: PLOT_H }} role="img" aria-label={hasData ? `Monthly cash flow, ${cols.length} months. Use the month buttons to read each value.` : 'No cash flow yet.'}>
              {TICKS.filter((t) => t !== 0).map((t) => (
                <div key={t} className="absolute inset-x-0 border-t border-dashed border-line" style={{ top: ZERO - t * (ZERO - 20) }} aria-hidden />
              ))}
              <div className="absolute inset-x-0 border-t-[1.5px] border-dashed border-[#555653]/70" style={{ top: ZERO }} aria-hidden />
              <div className="absolute inset-0 flex">
                {cols.map((p, i) => {
                  const on = i === sel
                  const up = scale(p.wallets)
                  const down = scale(p.beneficiaries)
                  return (
                    <button
                      key={p.label + i}
                      type="button"
                      onClick={() => setPicked(i)}
                      onMouseEnter={() => hasData && setPicked(i)}
                      disabled={!hasData}
                      aria-pressed={on}
                      aria-label={`${p.label}: ${formatMoney(p.wallets)} to wallets, ${formatMoney(p.beneficiaries)} to beneficiaries`}
                      className="relative flex-1 border-r border-dashed border-line last:border-r-0 focus-visible:z-10"
                    >
                      <span className="absolute inset-x-[10%] top-0 h-full" aria-hidden>
                        {up > 0 && (
                          <span className={clsx('absolute inset-x-0 rounded-t-[20px]', on ? 'bg-brand' : 'bg-gradient-to-b from-brand-soft to-white/0')} style={{ top: ZERO - up, height: up }}>
                            <span className="absolute inset-x-0 top-0 h-0.5 bg-brand" />
                          </span>
                        )}
                        {down > 0 && (
                          <span className={clsx('absolute inset-x-0 rounded-b-[18px]', on ? 'bg-[#191a19]' : 'bg-gradient-to-b from-white/0 to-[#f4f4f3]')} style={{ top: ZERO, height: down }}>
                            <span className="absolute inset-x-0 bottom-0 h-0.5 bg-ink" />
                          </span>
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>
              {sel >= 0 && hasData && (
                <>
                  <div className="pointer-events-none absolute top-0 h-full border-l-[1.5px] border-dashed border-ink" style={{ left: `${((sel + 1) / cols.length) * 100}%` }} aria-hidden />
                  <span className="pointer-events-none absolute grid size-3 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-brand bg-white" style={{ left: `${((sel + 1) / cols.length) * 100}%`, top: ZERO }} aria-hidden>
                    <span className="size-1.5 rounded-full bg-brand" />
                  </span>
                  <div
                    className="pointer-events-none absolute top-10 flex w-[166px] flex-col gap-3 rounded-xl border border-line bg-white p-3"
                    style={sel + 1 > cols.length * 0.75 ? { right: `${(1 - sel / cols.length) * 100}%`, marginRight: 12 } : { left: `${((sel + 1) / cols.length) * 100}%`, marginLeft: 12 }}
                    aria-hidden
                  >
                    <p className="text-xs text-ink-2">{cols[sel].label}</p>
                    <p className="flex items-center gap-2 text-sm font-medium text-black"><span className="size-[7px] rounded-full bg-brand" />{cols[sel].wallets ? "+" : ""}{formatMoney(cols[sel].wallets)}</p>
                    <p className="flex items-center gap-2 text-sm font-medium text-black"><span className="size-[7px] rounded-full bg-ink" />{cols[sel].beneficiaries ? "-" : ""}{formatMoney(cols[sel].beneficiaries)}</p>
                  </div>
                </>
              )}
            </div>
            <div className="flex text-center text-sm text-ink-2" aria-hidden>
              {cols.map((p, i) => <span key={p.label + i} className="flex-1 truncate">{p.label}</span>)}
            </div>
            {hasData && (
              <table className="sr-only">
                <caption>Cash flow by month</caption>
                <thead><tr><th>Month</th><th>To wallets</th><th>To beneficiaries</th></tr></thead>
                <tbody>{cols.map((p, i) => <tr key={i}><td>{p.label}</td><td>{formatMoney(p.wallets)}</td><td>{formatMoney(p.beneficiaries)}</td></tr>)}</tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
