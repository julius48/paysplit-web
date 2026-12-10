/** Allocated vs remaining ring. Values are proportions; the label carries the real numbers for AT. */
export function Donut({ allocated, total, center, label }: { allocated: number; total: number; center: React.ReactNode; label: string }) {
  const pct = total > 0 ? Math.min(1, Math.max(0, allocated / total)) : 0
  const r = 70
  const c = 2 * Math.PI * r
  return (
    <div className="relative mx-auto size-52" role="img" aria-label={label}>
      <svg viewBox="0 0 180 180" className="size-full -rotate-90">
        <circle cx="90" cy="90" r={r} fill="none" stroke="#e6e8eb" strokeWidth="14" />
        <circle cx="90" cy="90" r={r} fill="none" stroke="#33a6f4" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} />
        <circle cx="90" cy="90" r={r - 16} fill="none" stroke="#d5d8dc" strokeWidth="1" strokeDasharray="3 4" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{center}</div>
    </div>
  )
}
