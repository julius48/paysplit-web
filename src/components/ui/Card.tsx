import clsx from 'clsx'
import type { HTMLAttributes, ReactNode } from 'react'

/** White inner card (Figma "Finance insight": white, #E4E4E4 border, 20px radius). */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx('rounded-[20px] border border-line bg-white', className)} {...rest} />
}

/** Grey section card with a heading row (Figma "Transaction history" / "Financial": #F9F9F9, 24px radius, 8px padding). */
export function Section({ title, action, children, className, bodyClassName }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={clsx('flex flex-col gap-2.5 rounded-3xl border border-line bg-panel p-2', className)}>
      {(title || action) && (
        <div className="flex min-h-[41px] flex-wrap items-center gap-3 px-4 pt-1">
          {title && <h2 className="flex-1 text-lg text-ink">{title}</h2>}
          {action}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  )
}

export function CardHeader({ title, action, as: Tag = 'h2' }: { title: ReactNode; action?: ReactNode; as?: 'h2' | 'h3' }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 pt-3">
      <Tag className="text-lg text-ink">{title}</Tag>
      {action}
    </div>
  )
}

/** The rounded white page container every screen sits in (Figma "Dashboard panels": 32px radius, 16px padding). */
export function Panel({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx('rounded-[32px] border border-line bg-white p-2 pb-3 sm:p-4 sm:pb-5', className)} {...rest} />
}
