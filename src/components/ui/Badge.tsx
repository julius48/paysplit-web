import clsx from 'clsx'
import { titleCase } from '../../lib/format'

type Tone = 'success' | 'danger' | 'warning' | 'neutral' | 'info'
const tones: Record<Tone, string> = {
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  warning: 'bg-warning-soft text-warning',
  neutral: 'bg-canvas text-ink-2 border border-line',
  info: 'bg-brand-soft text-brand',
}

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={clsx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', tones[tone], className)}>{children}</span>
}

const STATUS_TONE: Record<string, Tone> = {
  success: 'success', successful: 'success', completed: 'success', approved: 'success', active: 'success', verified: 'success',
  failed: 'danger', rejected: 'danger', reversed: 'danger', unavailable: 'danger',
  pending: 'warning', processing: 'warning', retrying: 'warning', in_progress: 'warning', pending_review: 'warning', partially_completed: 'warning', action_required: 'warning',
  paused: 'neutral', draft: 'neutral', not_started: 'neutral', skipped: 'neutral',
}

/** Status pill: colour AND text, so meaning never relies on colour alone. */
export function StatusBadge({ status }: { status?: string | null }) {
  if (!status) return <Badge>Unknown</Badge>
  const key = status.toLowerCase()
  return <Badge tone={STATUS_TONE[key] ?? 'neutral'}>{titleCase(key)}</Badge>
}
