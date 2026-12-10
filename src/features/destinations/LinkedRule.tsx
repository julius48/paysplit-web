import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useRules } from '../../api/hooks'
import type { SplitRule } from '../../api/types'
import { Icon } from '../../components/ui/Icon'
import { formatMoney } from '../../lib/money'
import { RuleFormModal } from '../rules/RuleFormModal'

const lastModified = (r: SplitRule) => {
  const v = r.updatedAt ?? r.createdAt
  if (!v) return undefined
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? undefined : `${d.toLocaleDateString('en-US', { month: 'short' })}, ${d.getDate()} ${d.getFullYear()}`
}

function ReconfigureButton({ onClick, full }: { onClick: () => void; full?: boolean }) {
  return (
    <button onClick={onClick} className={`flex h-[37px] items-center justify-center gap-2 rounded-lg border border-brand bg-white px-3.5 text-sm text-brand hover:bg-brand-soft ${full ? 'w-full' : ''}`}>
      <Icon name="refresh" size={16} /> Reconfigure Rule
    </button>
  )
}

/**
 * Figma "Linked Rule": allocation method/value, last modified and "Reconfigure Rule" (opens the rule editor).
 * Without a rule it offers to create one (each destination has at most one rule).
 */
export function LinkedRule({ rule, destinationId, createHref, layout = 'row' }: { rule?: SplitRule | null; destinationId: string; createHref: string; layout?: 'row' | 'stack' }) {
  const rules = useRules()
  const [editing, setEditing] = useState(false)
  const list = rules.data ?? []
  // The destination payload may omit its rule; fall back to the rules list.
  const full = (rule ? list.find((r) => r.id === rule.id) ?? rule : null) ?? list.find((r) => [r.walletId, r.beneficiaryId, r.wallet?.id, r.beneficiary?.id].includes(destinationId)) ?? null
  const value = full ? (full.method === 'percentage' ? `${full.value}%` : formatMoney(full.value)) : undefined
  const modified = full ? lastModified(full) : undefined

  const empty = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-ink-2">No rule yet, so nothing is sent here automatically.</p>
      <Link to={createHref} className="flex h-[37px] items-center rounded-lg bg-brand px-3.5 text-sm text-white hover:bg-brand-hover">Create Split Rule</Link>
    </div>
  )

  return (
    <section aria-labelledby="linked-rule-h" className="flex flex-col gap-4">
      <h2 id="linked-rule-h" className="px-3 pt-3 text-lg text-ink sm:px-5">Linked Rule</h2>
      <div className="rounded-[20px] border border-line bg-white p-4">
        {!full ? empty : layout === 'row' ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-2">
              <p className="text-sm text-ink-2">Allocation Method/Value</p>
              <p className="text-lg font-semibold text-ink">{value}{full.status === 'paused' && <span className="ml-2 text-sm font-normal text-ink-2">(paused)</span>}</p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {modified && <p className="text-sm text-[#727272]">Last Modified: {modified}</p>}
              <ReconfigureButton onClick={() => setEditing(true)} />
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-ink-2">Allocation Method &amp; Value</p>
            <p className="text-lg font-semibold text-ink">{value}{full.status === 'paused' && <span className="ml-2 text-sm font-normal text-ink-2">(paused)</span>}</p>
            <ReconfigureButton full onClick={() => setEditing(true)} />
            {modified && <p className="pt-2 text-sm text-[#727272]">Last Modified: {modified}</p>}
          </div>
        )}
      </div>
      {full && <RuleFormModal open={editing} onOpenChange={setEditing} rule={full} />}
    </section>
  )
}
