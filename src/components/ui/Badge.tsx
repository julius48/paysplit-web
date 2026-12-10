import clsx from 'clsx'
import { titleCase } from '../../lib/format'

type Tone = 'success' | 'danger' | 'warning' | 'neutral' | 'info'
const tones: Record<Tone, string> = {
  success: 'bg-success-soft text-success-badge',
  danger: 'bg-danger-soft text-danger-badge',
  warning: 'bg-warning-soft text-warning',
  neutral: 'bg-panel text-ink-2',
  info: 'bg-brand-soft text-[#1a7fc2]',
}

/** Figma "Badge": 20px radius, 6×4 padding, 12px medium. */
export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={clsx('inline-flex items-center rounded-[20px] px-1.5 py-1 text-xs leading-[1.4] font-medium whitespace-nowrap', tones[tone], className)}>{children}</span>
}

/** Figma "Category" chip: #F9F9F9, bordered, 8px radius. */
export function Chip({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex rounded-lg border border-line bg-panel px-3 py-[5px] text-sm whitespace-nowrap text-black">{children}</span>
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
