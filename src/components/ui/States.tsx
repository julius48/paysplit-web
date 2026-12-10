import clsx from 'clsx'
import { AlertTriangle, Loader2, WifiOff } from 'lucide-react'
import type { ReactNode } from 'react'
import { ApiError, errorMessage } from '../../lib/api'
import { Button } from './Button'

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 p-8 text-muted">
      <Loader2 className="size-5 animate-spin" aria-hidden />
      <span className="text-sm">{label}…</span>
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('skeleton', className)} aria-hidden />
}

/** A list-shaped placeholder; announced once as "Loading" for screen readers. */
export function SkeletonRows({ rows = 4, label = 'Loading' }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-3 p-5">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  )
}

/** Figma empty state: plain centred title + description, optional small action. */
export function EmptyState({ title, description, action, icon }: { title: string; description?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1 px-6 py-12 text-center">
      {icon && <div className="mb-2" aria-hidden>{icon}</div>}
      <p className="text-lg text-black">{title}</p>
      {description && <p className="max-w-xs text-sm text-black">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry, compact }: { error: unknown; onRetry?: () => void; compact?: boolean }) {
  const offline = error instanceof ApiError && error.isNetwork
  const Icon = offline ? WifiOff : AlertTriangle
  return (
    <div role="alert" className={clsx('flex flex-col items-center gap-3 text-center', compact ? 'p-4' : 'px-6 py-12')}>
      <div className="grid size-12 place-items-center rounded-full bg-danger-soft text-danger" aria-hidden>
        <Icon className="size-6" />
      </div>
      <p className="font-medium text-ink">{offline ? 'Connection problem' : "We couldn't load this"}</p>
      <p className="max-w-sm text-sm text-muted">{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

/**
 * Renders exactly one of loading / error / empty / content for a query.
 * Keeps every screen's state handling consistent.
 */
export function QueryState<T>({
  query,
  loading,
  empty,
  isEmpty,
  children,
}: {
  query: { data: T | undefined; isPending: boolean; isError: boolean; error: unknown; refetch: () => unknown }
  loading?: ReactNode
  empty?: ReactNode
  isEmpty?: (data: T) => boolean
  children: (data: T) => ReactNode
}) {
  if (query.isPending) return <>{loading ?? <SkeletonRows />}</>
  if (query.isError || query.data === undefined) return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  if (empty && isEmpty?.(query.data)) return <>{empty}</>
  return <>{children(query.data)}</>
}
