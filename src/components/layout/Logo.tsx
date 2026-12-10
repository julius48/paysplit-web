import clsx from 'clsx'

export function Logo({ invert }: { invert?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#33a6f4" />
        <path d="M9 23 23 9" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M9 14a5 5 0 0 1 5-5M23 18a5 5 0 0 1-5 5" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
      </svg>
      <span className={clsx('text-lg font-semibold', invert ? 'text-white' : 'text-ink')}>Paysplit</span>
    </span>
  )
}
