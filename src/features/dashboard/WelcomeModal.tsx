import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMe } from '../../api/hooks'
import check from '../../assets/welcome/check.svg'
import ray0 from '../../assets/welcome/ray0.svg'
import ray1 from '../../assets/welcome/ray1.svg'
import ray2 from '../../assets/welcome/ray2.svg'
import ray3 from '../../assets/welcome/ray3.svg'
import ray4 from '../../assets/welcome/ray4.svg'
import ray5 from '../../assets/welcome/ray5.svg'
import ray6 from '../../assets/welcome/ray6.svg'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Modal } from '../../components/ui/Modal'
import { pickStr } from '../../lib/pick'

// Figma "Badge 2": seven rays, each a 248×177 wedge in a 609px square, turned in 52.61° steps.
const RAYS = [ray0, ray1, ray2, ray3, ray4, ray5, ray6]
const TURNS = [0, 52.61, 105.22, 157.84, -149.55, -96.94, -44.33]

/** Figma welcome modal (6026:26835), shown once after sign-up: Go to Dashboard / Continue to KYC. */
export function WelcomeModal({ initiallyOpen }: { initiallyOpen: boolean }) {
  const [open, setOpen] = useState(initiallyOpen)
  const navigate = useNavigate()
  const me = useMe(initiallyOpen)
  const firstName = pickStr(me.data, 'firstName', 'first_name')
  const close = () => {
    setOpen(false)
    navigate('.', { replace: true, state: null })
  }
  return (
    <Modal
      open={open}
      onOpenChange={(o) => !o && close()}
      size="xl"
      hideClose
      hero={<Sunburst />}
      title={firstName ? `Welcome to PaySplit, ${firstName}` : 'Welcome to PaySplit'}
      description={<span className="mx-auto block max-w-[511px] text-[#475467]">Your account and security credentials are confirmed. Let's personalise your profile and set up your salary partitions in under 3 minutes.</span>}
      footer={
        <>
          <Button variant="secondary" onClick={close}>Go to Dashboard</Button>
          <Button onClick={() => { setOpen(false); navigate('/kyc', { replace: true }) }}>Continue to KYC</Button>
        </>
      }
    >
      <ol className="flex flex-col gap-4 sm:flex-row">
        <StepCard step={1} title="Profile & Identity Verification" caption="Biometric liveness" />
        <StepCard step={2} title="Setup Checklist" caption="Income, vaults & rules" />
      </ol>
    </Modal>
  )
}

function Sunburst() {
  return (
    <div aria-hidden className="relative h-[269px] overflow-hidden">
      <div className="absolute top-[calc(50%+23px)] left-1/2">
        {RAYS.map((src, i) => (
          <div key={src} className="absolute size-[609px] -translate-1/2" style={{ rotate: `${TURNS[i]}deg` }}>
            <img src={src} alt="" width={248} height={177} className="absolute top-[35.52%] left-[59.23%]" />
          </div>
        ))}
        <div className="absolute grid size-[143px] -translate-1/2 place-items-center rounded-full bg-gradient-to-b from-black to-brand">
          <img src={check} alt="" width={80} height={60} className="translate-y-px" />
        </div>
      </div>
    </div>
  )
}

function StepCard({ step, title, caption }: { step: number; title: string; caption: string }) {
  return (
    <li className="flex flex-1 flex-col items-start gap-3 rounded-[20px] border border-line bg-white px-6 py-4 text-left">
      <span className="flex items-center gap-2.5 rounded-full bg-[#f0f1f5] px-3 py-1 text-xs leading-6 tracking-[0.3px] text-[#9a9ba0]">
        <Icon name="star" size={14} /> Step {step}
      </span>
      <span className="flex flex-col gap-2">
        <span className="text-lg leading-5 font-semibold tracking-[0.3px] text-[#121212]">{title}</span>
        <span className="text-sm leading-6 text-[#4f4e55]">{caption}</span>
      </span>
    </li>
  )
}
