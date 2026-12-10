import clsx from 'clsx'

/** Filter pills ("All / Active / Paused"). A radio group so arrow keys and screen readers behave. */
/** Figma "Tab / Outline Menu": #F9F9F9 track, selected tab tinted with a white border. */
export function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full self-start overflow-x-auto rounded-[14px] bg-panel p-[3px]">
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
            className={clsx('shrink-0 whitespace-nowrap rounded-xl border px-3 py-2 text-sm leading-[1.5] transition-colors', active ? 'border-white bg-[#0000000d] font-medium text-black' : 'border-transparent text-[#888] hover:text-ink')}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
