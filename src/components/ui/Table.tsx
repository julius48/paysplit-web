import clsx from 'clsx'
import { useId, type ReactNode } from 'react'
import { Icon } from './Icon'
import { MaskIcon } from './MaskIcon'

/** Figma "Search field": 40px, 12px radius, search-normal icon. */
export function SearchField({ value, onChange, label = 'Search', className, inputRef }: { value: string; onChange: (v: string) => void; label?: string; className?: string; inputRef?: React.Ref<HTMLInputElement> }) {
  const id = useId()
  return (
    <div className={clsx('flex h-10 w-full items-center gap-3 rounded-xl border border-line bg-white px-3.5 focus-within:border-brand sm:w-[146px]', className)}>
      <Icon name="search-normal" size={20} />
      <label htmlFor={id} className="sr-only">{label}</label>
      <input id={id} ref={inputRef} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Search" className="min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-[#60635f] focus:outline-none" />
    </div>
  )
}

/** Figma "Filter": grey pill group, selected option white. Radio group with arrow keys. */
export function FilterTabs<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex h-10 max-w-full items-center overflow-x-auto rounded-xl border border-line bg-[#e4e4e445] p-0.5">
      {options.map((o, i) => {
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
              const next = options[(i + (e.key === 'ArrowRight' ? 1 : options.length - 1)) % options.length]
              onChange(next.value)
              ;(e.currentTarget.parentElement?.children[options.indexOf(next)] as HTMLElement | undefined)?.focus()
            }}
            className={clsx('flex h-full shrink-0 items-center rounded-[10px] px-2 text-sm whitespace-nowrap text-black', active && 'bg-white shadow-[0_0_1px_#00000040]')}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/** Grey section with title + tools, a white rounded table inside, and an optional footer row. */
export function TableCard({ title, tools, footer, children, className }: { title: ReactNode; tools?: ReactNode; footer?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={clsx('flex flex-col gap-2.5 rounded-3xl border border-line bg-panel p-2', className)}>
      <div className="flex flex-col gap-3 px-4 pt-1 sm:min-h-[41px] sm:flex-row sm:items-center">
        <h2 className="flex-1 text-lg text-ink">{title}</h2>
        {tools && <div className="flex flex-wrap items-center gap-3">{tools}</div>}
      </div>
      <div className="overflow-hidden rounded-[20px] border border-line bg-white">{children}</div>
      {footer && <div className="flex flex-wrap items-center justify-between gap-3 px-2.5 py-1.5 text-sm text-[#7c7c7c]">{footer}</div>}
    </section>
  )
}

/** Header/body cell classes for the Figma table (46px header, 50px rows, 14px side padding). */
export const th = 'h-[46px] px-3.5 text-left text-xs font-normal whitespace-nowrap text-ink-2 first:pl-3.5'
export const td = 'h-[50px] px-3.5 text-sm whitespace-nowrap text-ink'
export const tr = 'border-t border-line'

/** Decorative row-select box from the design (no bulk actions exist, so it is hidden from assistive tech). */
export function RowBox() {
  return <span aria-hidden className="block size-3.5 rounded-[3px] border border-line bg-white" />
}

/** Figma pagination: muted prev chevron, numbers, current page as a black circle, next in a grey circle. */
export function Pagination({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  if (totalPages <= 1) return null
  const pages: (number | '…')[] = []
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1 || (page <= 3 && p <= 5)) pages.push(p)
    else if (pages[pages.length - 1] !== '…') pages.push('…')
  }
  return (
    <nav aria-label="Pagination" className="flex items-center gap-1">
      <button className="grid size-8 place-items-center rounded-full text-[#c4c4c4] enabled:text-ink enabled:hover:bg-white disabled:cursor-not-allowed" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
        <MaskIcon name="arrow-left" size={16} />
      </button>
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`e${i}`} className="grid size-8 place-items-center text-sm text-ink" aria-hidden>…</span>
        ) : (
          <button key={p} onClick={() => onPage(p)} aria-current={p === page ? 'page' : undefined} aria-label={`Page ${p}`} className={clsx('grid size-8 place-items-center rounded-full text-sm', p === page ? 'bg-black text-white' : 'text-ink hover:bg-white')}>
            {p}
          </button>
        ),
      )}
      <button className="grid size-8 place-items-center rounded-full bg-[#ececec] text-ink hover:bg-white disabled:cursor-not-allowed disabled:opacity-40" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page">
        <MaskIcon name="arrow-right" size={16} />
      </button>
    </nav>
  )
}
