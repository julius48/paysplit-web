import { Link } from 'react-router-dom'
import type { SplitRule } from '../../api/types'
import { StatusBadge } from '../../components/ui/Badge'
import { Card, CardHeader } from '../../components/ui/Card'
import { formatMoney } from '../../lib/money'

/** A destination's single rule: create one if missing, reconfigure if present (PRD FR-09/FR-13). */
export function LinkedRule({ rule, createHref }: { rule?: SplitRule | null; createHref: string }) {
  return (
    <Card>
      <CardHeader title="Linked split rule" as="h2" />
      <div className="px-5 pb-5">
        {rule ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line p-4">
            <div>
              <p className="font-medium">{rule.name}</p>
              <p className="text-sm text-ink-2">Priority {rule.priority} · {rule.method === 'percentage' ? `${rule.value}% of salary` : formatMoney(rule.value)}</p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={rule.status} />
              <Link to="/split-rules" className="text-sm font-medium text-brand hover:underline">Reconfigure</Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-canvas p-4">
            <p className="text-sm text-ink-2">No rule yet — nothing is sent here automatically.</p>
            <Link to={createHref} className="inline-flex h-10 items-center rounded-xl bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover">Create split rule</Link>
          </div>
        )}
      </div>
    </Card>
  )
}
