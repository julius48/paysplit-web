import { useNavigate } from 'react-router-dom'
import profileArt from '../../assets/kyc/profile.webp'
import { Icon } from '../../components/ui/Icon'
import { useKycGate } from './useKycGate'

/** Figma "Complete Onboarding" banner: shown until KYC is approved. */
export function KycBanner() {
  const { approved, loading, status } = useKycGate()
  const navigate = useNavigate()
  if (loading || approved) return null
  const pending = /pending|review|processing|submitted/.test(status)
  return (
    <div className="px-4 py-5 sm:px-9">
      <div className="border-b border-line px-0 py-4 sm:px-7">
        <div
          className="flex flex-col gap-4 rounded-[20px] border-[0.5px] border-brand p-5 sm:flex-row sm:items-center sm:justify-between"
          style={{ backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,.05), rgba(51,167,245,.05)), linear-gradient(90deg, #fff, #fff)' }}
        >
          <div className="flex items-start gap-4">
            <span className="relative h-12 w-[38px] shrink-0 overflow-hidden" aria-hidden>
              <img src={profileArt} alt="" className="absolute top-[-17.38%] left-[-35.31%] h-[134.11%] w-[169.4%] max-w-none" />
            </span>
            <div>
              <p className="bg-gradient-to-r from-brand to-black bg-clip-text font-['DM_Sans'] text-base leading-[1.5] font-semibold text-transparent">
                {pending ? 'Verification in review' : 'Complete Onboarding'}
              </p>
              <p className="font-['Plus_Jakarta_Sans'] text-sm leading-6 text-[#101010]">
                {pending ? 'We’re checking your details. Splits and transfers unlock as soon as you’re approved.' : 'Verify your account to unlock splitting and get a dedicated account number'}
              </p>
            </div>
          </div>
          {!pending && (
            <button onClick={() => navigate('/kyc')} className="flex h-[60px] shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm leading-[1.3] text-white shadow-[0_0_1px_#00000040] hover:bg-brand-hover">
              Complete Onboarding <Icon name="arrow-right-white-2" size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
