import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMe, useProfile, useSalaryAccount } from '../../api/hooks'
import copyIcon from '../../assets/icons/copy-bold.svg'
import { pickStr } from '../../lib/pick'
import { useAuth } from '../../features/auth/AuthProvider'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { Avatar } from './Avatar'
import { toast } from 'sonner'

/** Figma: profile pill → account card (6170:43191) → "Sign out of Paysplit?" (6170:44337). */
export function AccountModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data: me } = useMe()
  const profile = useProfile()
  const acc = useSalaryAccount()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState(false)
  const name = [me?.firstName, me?.lastName].filter(Boolean).join(' ')
  const tier = pickStr(profile.data, 'tier', 'kycTier', 'user.tier') ?? (me?.kycStatus === 'approved' ? 'Tier 2' : 'Tier 1')
  const number = pickStr(acc.data, 'accountNumber', 'accounts.0.accountNumber', 'account.accountNumber')
  const accName = pickStr(acc.data, 'accountName', 'accounts.0.accountName') ?? name
  const bank = pickStr(acc.data, 'bankName', 'accounts.0.bankName') ?? 'Providus Bank / PaySplit'

  return (
    <>
      <Modal
        open={open && !confirm}
        onOpenChange={onOpenChange}
        size="sm"
        align="left"
        title={
          <span className="flex items-center gap-3">
            <Avatar src={me?.profileImageUrl ?? me?.avatarUrl} name={name} size={45} />
            <span className="flex flex-col leading-[1.45]">
              <span className="font-['DM_Sans'] text-xl font-semibold text-black">{name || 'Your account'}</span>
              <span className="font-['DM_Sans'] text-sm font-normal text-[#888]">{tier}</span>
            </span>
          </span>
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(true)}>Log Out</Button>
            <Button onClick={() => { onOpenChange(false); navigate('/settings') }}>View Profile</Button>
          </>
        }
      >
        <dl className="-mx-6 -mb-2 flex flex-col gap-3 border-t border-[#e4e7ec] px-6 pt-6 leading-[1.45]">
          <div className="flex items-start justify-between">
            <div>
              <dt className="text-sm text-[#888]">Account Number:</dt>
              <dd className="font-['DM_Sans'] text-[28px] font-medium text-black">{number ?? 'Pending verification'}</dd>
            </div>
            {number && (
              <button
                className="rounded-md p-1 hover:bg-panel"
                aria-label="Copy account number"
                onClick={() => navigator.clipboard.writeText(number).then(() => toast.success('Account number copied'), () => toast.error('Could not copy'))}
              >
                <img src={copyIcon} alt="" aria-hidden width={24} height={24} />
              </button>
            )}
          </div>
          <div>
            <dt className="text-sm text-[#888]">Account Name:</dt>
            <dd className="font-['DM_Sans'] font-medium text-black">{accName || '—'}</dd>
          </div>
          <div>
            <dt className="text-sm text-[#888]">Bank Name:</dt>
            <dd className="font-['DM_Sans'] font-medium text-black">{bank}</dd>
          </div>
        </dl>
      </Modal>
      <SignOutModal open={open && confirm} onOpenChange={(o) => { if (!o) { setConfirm(false); onOpenChange(false) } }} />
    </>
  )
}

export function SignOutModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      align="left"
      hideClose
      title="Sign out of Paysplit?"
      description="If you sign out You’ll need to sign in again to access your account."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button loading={busy} onClick={async () => { setBusy(true); await signOut(); navigate('/login') }}>Sign out</Button>
        </>
      }
    />
  )
}
