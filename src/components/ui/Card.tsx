import clsx from 'clsx'
import type { HTMLAttributes, ReactNode } from 'react'

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx('rounded-[var(--radius-card)] border border-line bg-white', className)} {...rest} />
}

export function CardHeader({ title, action, as: Tag = 'h2' }: { title: ReactNode; action?: ReactNode; as?: 'h2' | 'h3' }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
      <Tag className="text-lg font-medium text-ink">{title}</Tag>
      {action}
    </div>
  )
}
