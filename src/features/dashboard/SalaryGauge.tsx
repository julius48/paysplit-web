import ring from '../../assets/icons/balance-ring.webp'
import { formatMoney } from '../../lib/money'

/** Arc path on a circle (angles in degrees, 0 = 3 o'clock, clockwise). */
function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)]
  const [x1, y1] = p(from)
  const [x2, y2] = p(to)
  return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`
}

/**
 * Figma "Available balance gauge": wallets arc (#33A7F5), beneficiaries arc (#171918),
 * remaining salary in grey, with the dashed balance ring and the remainder in the centre.
 */
export function SalaryGauge({ salary, wallets, beneficiaries, remaining }: { salary: number; wallets: number; beneficiaries: number; remaining: number }) {
  const safe = salary > 0 ? salary : 1
  const gap = 6
  const start = 125
  const segs = [
    { v: Math.max(0, wallets) / safe, color: '#33a7f5' },
    { v: Math.max(0, beneficiaries) / safe, color: '#171918' },
    { v: Math.max(0, salary > 0 ? remaining / safe : 1), color: '#e4e4e4' },
  ].filter((s) => s.v > 0.001)
  let a = start
  const leftPct = salary > 0 ? Math.round((remaining / salary) * 100) : null
  return (
    <div className="relative mx-auto size-[200px]" role="img" aria-label={`${formatMoney(wallets)} to wallets and ${formatMoney(beneficiaries)} to beneficiaries; ${formatMoney(remaining)} of ${formatMoney(salary)} salary remaining`}>
      <svg viewBox="0 0 188 188" className="absolute top-2.5 left-1.5 size-[188px]" aria-hidden>
        {segs.map((s, i) => {
          const sweep = Math.max(1, s.v * 360 - (segs.length > 1 ? gap : 0))
          const d = sweep >= 359.9 ? null : arc(94, 94, 89, a, a + sweep)
          a += s.v * 360
          return d ? <path key={i} d={d} fill="none" stroke={s.color} strokeWidth={10} strokeLinecap="round" /> : <circle key={i} cx={94} cy={94} r={89} fill="none" stroke={s.color} strokeWidth={10} />
        })}
      </svg>
      <img src={ring} alt="" aria-hidden className="absolute top-[20px] left-[14px] size-[172px]" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 pt-2.5 text-center">
        <p className="w-[90px] text-[10px] font-medium text-black">Salary Remaining</p>
        <p className="text-[22px] font-semibold text-ink">{formatMoney(remaining)}</p>
        <p className="text-[10px] text-success">{leftPct === null ? '-% Left' : `${leftPct}% Left`}</p>
      </div>
    </div>
  )
}
