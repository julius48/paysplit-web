import { zodResolver } from '@hookform/resolvers/zod'
import clsx from 'clsx'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { MONEY_KEYS, qk, useApiMutation, useIncome } from '../../api/hooks'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { MaskIcon } from '../../components/ui/MaskIcon'
import { Modal } from '../../components/ui/Modal'
import { api } from '../../lib/api'
import { koboToInput, parseMoneyToKobo } from '../../lib/money'
import { ordinal } from '../../lib/ordinal'
import { BeneficiaryFormModal } from '../destinations/BeneficiaryFormModal'
import { WalletFormModal } from '../destinations/WalletFormModal'
import { RuleFormModal } from '../rules/RuleFormModal'
import { StepFrame } from './StepFrame'

const STEPS = [
  { icon: 'briefcase', title: 'Income', caption: 'Salary Info' },
  { icon: 'wallet-step', title: 'Wallets', caption: 'Savings Pocket' },
  { icon: 'document-text-bold', title: 'Recipients', caption: 'Beneficiary' },
  { icon: 'share-bold', title: 'Rules', caption: 'Split Strategy' },
] as const

/**
 * Figma "Configure your Salary Partitions" checklist (6113:34494 → 6156:39916):
 * income → first wallet → first recipient → first split rule, each step saved as you go.
 */
export function SetupChecklistModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [step, setStep] = useState(0)
  const [walletId, setWalletId] = useState<string>()
  useEffect(() => { if (open) { setStep(0); setWalletId(undefined) } }, [open])
  const preset = useMemo(() => (walletId ? { destinationType: 'wallet' as const, destinationId: walletId } : undefined), [walletId])
  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1))
  const back = () => setStep((s) => Math.max(s - 1, 0))

  return (
    <Modal open={open} onOpenChange={onOpenChange} size="lg" decorated bleed title="Configure your Salary Partitions" description="Complete 4 steps to activate automated payroll distribution.">
      <div className="px-6 pb-5">
        <Stepper current={step} />
      </div>
      {step === 0 && <IncomeStep onNext={next} />}
      {step === 1 && (
        <WalletFormModal
          open
          onOpenChange={() => {}}
          step={{
            title: 'Create First Wallet',
            onSaved: (id) => { setWalletId(id); next() },
            actions: ({ submit, pending }) => (
              <>
                <Button variant="secondary" onClick={back}>Go Back</Button>
                <Button onClick={submit} loading={pending}>Next</Button>
              </>
            ),
          }}
        />
      )}
      {step === 2 && (
        <BeneficiaryFormModal
          open
          onOpenChange={() => {}}
          step={{
            title: 'Create First Recipient/Beneficiary',
            boxed: true,
            onSaved: next,
            actions: ({ submit, pending, disabled }) => (
              <>
                <Button variant="secondary" onClick={back}>Go Back</Button>
                <Button onClick={submit} loading={pending} disabled={disabled}>Create Split Rule</Button>
              </>
            ),
          }}
        />
      )}
      {step === 3 && (
        <RuleFormModal
          open
          onOpenChange={() => {}}
          preset={preset}
          step={{
            title: 'Create First Split Rule',
            onSaved: () => { toast.success('Setup complete. Your salary will now split automatically.'); onOpenChange(false) },
            actions: ({ submit, pending, disabled }) => <Button onClick={submit} loading={pending} disabled={disabled}>Complete Setup &amp; Launch Dashboard</Button>,
          }}
        />
      )}
    </Modal>
  )
}

/** Four 114px steps joined by lines: blue once passed, half blue with a dot leaving the current step. */
function Stepper({ current }: { current: number }) {
  return (
    <ol className="flex items-start justify-center gap-2.5" aria-label="Setup progress">
      {STEPS.map((s, i) => {
        const reached = i <= current
        return (
          <li key={s.title} className="relative flex w-[72px] flex-col items-center gap-2 text-center sm:w-[114px]" aria-current={i === current ? 'step' : undefined}>
            {i < STEPS.length - 1 && (
              <span aria-hidden className="absolute top-6 left-[calc(50%+24px)] h-0.5 w-[calc(100%-38px)] bg-[#e4e4e4]">
                <span className={clsx('absolute inset-y-0 left-0 bg-brand', i < current ? 'w-full' : i === current ? 'w-1/2' : 'w-0')} />
                {i === current && <span className="absolute top-1/2 left-1/2 size-2 -translate-1/2 rounded-full bg-brand" />}
              </span>
            )}
            <span className={clsx('relative grid size-12 place-items-center rounded-xl', reached ? 'bg-[#d2edff] text-brand' : 'border border-[#c8c8c8] bg-white text-[#c8c8c8]')}>
              <MaskIcon name={s.icon} size={24} />
            </span>
            <span className="flex flex-col gap-1 leading-[1.2]">
              <span className={clsx('text-base tracking-[-0.48px]', reached ? 'text-black' : 'text-[#1c1c1c]')}>{s.title}</span>
              <span className={clsx('text-xs tracking-[-0.36px]', reached ? 'text-black' : 'text-[#525252]')}>{s.caption}</span>
              <span className="sr-only">{i < current ? '(done)' : i === current ? '(current step)' : '(not started)'}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

const incomeSchema = z.object({
  employerName: z.string().trim().min(1, 'Enter your employer’s name').max(100),
  monthlyAmount: z.string().refine((v) => (parseMoneyToKobo(v) ?? 0) > 0, 'Enter your monthly salary, e.g. 850,000'),
  paydayDay: z.coerce.number().int().min(1).max(31),
})
type IncomeV = z.input<typeof incomeSchema>

/** Step 1: salary income source (PUT /setup/income). "Skip" moves on without saving. */
function IncomeStep({ onNext }: { onNext: () => void }) {
  const income = useIncome()
  const { register, handleSubmit, reset, formState: { errors } } = useForm<IncomeV>({ resolver: zodResolver(incomeSchema), defaultValues: { employerName: '', monthlyAmount: '', paydayDay: 25 } })
  useEffect(() => {
    if (income.data) reset({ employerName: income.data.employerName ?? '', monthlyAmount: koboToInput(income.data.monthlyAmount), paydayDay: income.data.paydayDay ?? 25 })
  }, [income.data, reset])
  const save = useApiMutation(
    (v: IncomeV) => api('/setup/income', { method: 'PUT', body: { employerName: String(v.employerName).trim(), monthlyAmount: parseMoneyToKobo(String(v.monthlyAmount)), paydayDay: Number(v.paydayDay) } }),
    [qk.income, qk.rulesSummary, ...MONEY_KEYS],
  )
  const submit = handleSubmit((v) => save.mutate(v, { onSuccess: () => { toast.success('Income saved'); onNext() } }))

  return (
    <StepFrame
      title="Salary Income Source"
      footer={
        <>
          <Button variant="secondary" onClick={onNext}>Skip</Button>
          <Button onClick={() => void submit()} loading={save.isPending}>Next</Button>
        </>
      }
    >
      <form noValidate className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); void submit() }}>
        <FormError error={save.error} />
        <Input label="Employer" autoComplete="organization" placeholder="Talent Nation" error={errors.employerName?.message} {...register('employerName')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Monthly Salary Amount" inputMode="decimal" placeholder="₦850,000" error={errors.monthlyAmount?.message} {...register('monthlyAmount')} />
          <Select label="Expected Payday Day of Month" error={errors.paydayDay?.message} {...register('paydayDay')}>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{ordinal(d)}</option>)}
          </Select>
        </div>
      </form>
    </StepFrame>
  )
}
