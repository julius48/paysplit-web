import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'

/** "Welcome to PaySplit" shown once after sign-up: Continue to KYC / Go to Dashboard. */
export function WelcomeModal({ initiallyOpen }: { initiallyOpen: boolean }) {
  const [open, setOpen] = useState(initiallyOpen)
  const navigate = useNavigate()
  const close = () => {
    setOpen(false)
    navigate('.', { replace: true, state: null })
  }
  return (
    <Modal
      open={open}
      onOpenChange={(o) => !o && close()}
      title="Welcome to PaySplit"
      description="Your account is ready. Verify your identity to unlock salary splits and transfers — it takes about two minutes."
      footer={
        <>
          <Button variant="secondary" onClick={close}>Go to Dashboard</Button>
          <Button onClick={() => { setOpen(false); navigate('/kyc', { replace: true }) }}>Continue to KYC</Button>
        </>
      }
    />
  )
}
