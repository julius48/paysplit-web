import { useMe } from '../../api/hooks'

/** One place that decides whether money-moving actions are unlocked. The backend enforces it too. */
export function useKycGate() {
  const me = useMe()
  const raw = String(me.data?.onboarding?.kycStatus ?? me.data?.kycStatus ?? (me.data?.onboarding?.kycCompleted ? 'approved' : 'not_started')).toLowerCase()
  return { status: raw, approved: raw === 'approved' || raw === 'verified', loading: me.isPending }
}
