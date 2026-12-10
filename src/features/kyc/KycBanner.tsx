import { ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { titleCase } from '../../lib/format'
import { useKycGate } from './useKycGate'

/** Explains *why* money actions are locked and what to do next (PRD FR-02/FR-06). */
export function KycBanner({ compact }: { compact?: boolean }) {
  const { approved, status, loading } = useKycGate()
  if (loading || approved) return null
  const pending = status.includes('pending') || status === 'in_review'
  return (
    <div role="status" className="flex flex-col gap-3 rounded-2xl border border-warning/30 bg-warning-soft p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
        <div>
          <p className="font-medium text-ink">{pending ? 'Your verification is under review' : 'Verify your identity to start splitting'}</p>
          {!compact && (
            <p className="text-sm text-ink-2">
              Status: {titleCase(status)}. You can set up wallets, beneficiaries and rules now — splits and transfers unlock once KYC is approved.
            </p>
          )}
        </div>
      </div>
      {!pending && (
        <Link to="/kyc" className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover">
          Complete KYC
        </Link>
      )}
    </div>
  )
}
