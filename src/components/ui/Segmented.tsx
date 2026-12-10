import clsx from 'clsx'

/** Filter pills ("All / Active / Paused"). A radio group so arrow keys and screen readers behave. */
export function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-xl border border-line bg-canvas p-1">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
              e.preventDefault()
              const i = options.findIndex((x) => x.value === value)
              const next = options[(i + (e.key === 'ArrowRight' ? 1 : options.length - 1)) % options.length]
              onChange(next.value)
              ;(e.currentTarget.parentElement?.querySelectorAll('button')[options.indexOf(next)] as HTMLButtonElement | undefined)?.focus()
            }}
            className={clsx('min-h-8 shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm transition-colors', active ? 'bg-white font-medium text-ink shadow-sm' : 'text-ink-2 hover:text-ink')}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
