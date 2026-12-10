import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { useSalaryAccount } from '../../api/hooks'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { QueryState } from '../../components/ui/States'
import { StatusBadge } from '../../components/ui/Badge'
import { formatMoney } from '../../lib/money'

export function SalaryAccountModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const q = useSalaryAccount()
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Salary account details" description="Share these details with your employer or payroll team.">
      <QueryState query={q}>
        {(acc) => {
          const accounts = acc.accounts?.length ? acc.accounts : [acc]
          const provisioned = accounts.some((a) => a.accountNumber)
          if (!provisioned)
            return (
              <div className="rounded-2xl bg-warning-soft p-4 text-sm text-ink-2">
                <p className="font-medium text-ink">Your salary account isn’t ready yet</p>
                <p className="mt-1">It is issued once your identity is verified. Status: <StatusBadge status={acc.status ?? 'pending'} /></p>
              </div>
            )
          return (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Balance</span>
                <span className="text-lg font-semibold">{formatMoney(acc.balance)}</span>
              </div>
              {accounts.map((a, i) => (
                <dl key={i} className="divide-y divide-line rounded-2xl border border-line">
                  <Row label="Account name" value={a.accountName} />
                  <Row label="Account number" value={a.accountNumber} copy />
                  <Row label="Bank" value={a.bankName} />
                </dl>
              ))}
            </div>
          )
        }}
      </QueryState>
    </Modal>
  )
}

function Row({ label, value, copy }: { label: string; value?: string; copy?: boolean }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="flex items-center gap-2 font-medium text-ink">
        {value ?? '—'}
        {copy && value && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2"
            aria-label={copied ? 'Copied' : `Copy ${label.toLowerCase()}`}
            onClick={async () => {
              await navigator.clipboard.writeText(value)
              setCopied(true)
              setTimeout(() => setCopied(false), 2000)
            }}
          >
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          </Button>
        )}
        <span className="sr-only" aria-live="polite">{copied ? 'Copied to clipboard' : ''}</span>
      </dd>
    </div>
  )
}
