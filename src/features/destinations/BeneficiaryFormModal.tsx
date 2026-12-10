import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { MONEY_KEYS, useApiMutation, useBanks, useCategories } from '../../api/hooks'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Field'
import { MaskIcon } from '../../components/ui/MaskIcon'
import { FormError } from '../../components/ui/FormError'
import { Modal } from '../../components/ui/Modal'
import { api, errorMessage } from '../../lib/api'
import { unwrap } from '../../lib/list'
import { pickStr } from '../../lib/pick'
import { StepFrame, type StepMode } from '../setup/StepFrame'

const schema = z.object({
  bankCode: z.string().min(1, 'Choose the bank'),
  accountNumber: z.string().trim().regex(/^\d{10}$/, 'Account numbers are 10 digits'),
  categoryId: z.string().min(1, 'Choose a category'),
  narration: z.string().max(100, 'Keep the narration under 100 characters').optional(),
})
type V = z.infer<typeof schema>

/** Add a recipient. The account name is looked up from the bank before saving (PRD FR-12). */
export function BeneficiaryFormModal({ open, onOpenChange, step }: { open: boolean; onOpenChange: (o: boolean) => void; step?: StepMode }) {
  const banks = useBanks()
  const cats = useCategories()
  const navigate = useNavigate()
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<V>({ resolver: zodResolver(schema) })
  const bankCode = watch('bankCode')
  const accountNumber = watch('accountNumber')

  const resolve = useMutation({ mutationFn: (b: { bankCode: string; accountNumber: string }) => api('/beneficiaries/resolve', { method: 'POST', body: b }) })
  const accountName = resolve.data ? pickStr(unwrap(resolve.data), 'accountName', 'account_name', 'name') : undefined

  useEffect(() => { if (open) { reset({ bankCode: '', accountNumber: '', categoryId: '', narration: '' }); resolve.reset() } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  // Look the name up as soon as we have a bank and 10 digits.
  useEffect(() => {
    resolve.reset()
    if (bankCode && /^\d{10}$/.test(accountNumber ?? '')) resolve.mutate({ bankCode, accountNumber })
  }, [bankCode, accountNumber]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = useApiMutation((v: V) => api('/beneficiaries', { method: 'POST', body: { ...v, narration: v.narration?.trim() || undefined } }), MONEY_KEYS)
  const submit = (andRule: boolean) =>
    handleSubmit((v) =>
      save.mutate(v, {
        onSuccess: (res) => {
          toast.success('Beneficiary saved')
          const r = unwrap<Record<string, unknown>>(res)
          const id = (r?.beneficiary as { id?: string } | undefined)?.id ?? (r?.id as string | undefined)
          if (step) return step.onSaved(id)
          onOpenChange(false)
          if (andRule && id) navigate(`/split-rules?create=1&beneficiaryId=${id}`)
        },
      }),
    )()

  const canSave = !!accountName && !resolve.isPending
  const form = (
      <form noValidate className="grid gap-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); submit(false) }}>
        <div className="sm:col-span-2 empty:hidden"><FormError error={save.error} /></div>
        <div className="sm:col-span-2">
          <Select label="Bank Name *" placeholder={banks.isPending ? 'Loading banks…' : 'e.g Access bank'} error={errors.bankCode?.message ?? (banks.isError ? 'Could not load banks. Close and try again.' : undefined)} {...register('bankCode')}>
            {banks.data?.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Input label="Account  Number (10 Digits)" inputMode="numeric" maxLength={10} autoComplete="off" placeholder="e.g 1234567898" error={errors.accountNumber?.message} {...register('accountNumber')} />
          <div aria-live="polite" className="min-h-5 text-sm">
            {resolve.isPending && <span className="text-ink-2">Checking account…</span>}
            {accountName && <span className="flex items-center gap-2 text-[#0f9523]">{accountName} <MaskIcon name="tick-circle-bold" size={16} /></span>}
            {resolve.isError && <span className="text-danger-badge">{errorMessage(resolve.error)}</span>}
          </div>
        </div>
        <Select label="Select Category" placeholder="Select category" error={errors.categoryId?.message} {...register('categoryId')}>
          {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <div className="sm:col-span-2">
          <Input label="Payment Narration / Reference Note (optional)" placeholder="e.g., payment for rent" error={errors.narration?.message} {...register('narration')} />
        </div>
      </form>
  )
  if (step) return <StepFrame title={step.title} boxed={step.boxed} footer={step.actions({ submit: () => submit(false), pending: save.isPending, disabled: !canSave })}>{form}</StepFrame>
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      decorated
      title="Add Recipient/Beneficiary"
      footer={
        <>
          <Button variant="secondary" disabled={!canSave} onClick={() => submit(false)} loading={save.isPending}>Save</Button>
          <Button disabled={!canSave} onClick={() => submit(true)} loading={save.isPending}>Create Rule</Button>
        </>
      }
    >
      {form}
    </Modal>
  )
}
