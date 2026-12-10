import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from './Icon'

/** Figma "Metric": #EAF6FF→transparent card, 168px, title + arrow, 32px figure, footer line. */
export function MetricCard({ title, value, to, children, className = '' }: { title: string; value?: ReactNode; to?: string; children?: ReactNode; className?: string }) {
  const body = (
    <>
      <span className="flex items-center justify-between gap-2 text-base whitespace-nowrap text-ink">
        {title}
        {to && <Icon name="arrow-right" size={18} />}
      </span>
      {value !== undefined && <span className="flex h-20 items-end pt-9 text-[28px] leading-10 font-semibold whitespace-nowrap text-ink sm:text-[32px]">{value}</span>}
      {children && <span className="flex items-center justify-between gap-2 text-sm text-ink-2">{children}</span>}
    </>
  )
  const cls = `flex h-[168px] min-w-0 flex-col rounded-[20px] bg-gradient-to-b from-brand-soft to-transparent p-5 ${className}`
  return to ? <Link to={to} className={`${cls} hover:shadow-[0_0_1px_#00000040]`}>{body}</Link> : <div className={cls}>{body}</div>
}
