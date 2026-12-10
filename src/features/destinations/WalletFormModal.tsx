import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { MONEY_KEYS, useApiMutation, useCategories } from '../../api/hooks'
import type { AccentColor, Wallet } from '../../api/types'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { Modal } from '../../components/ui/Modal'
import { api } from '../../lib/api'
import { koboToInput, parseMoneyToKobo } from '../../lib/money'
import { unwrap } from '../../lib/list'
import { ACCENTS } from './walletStyle'
import { StepFrame, type StepMode } from '../setup/StepFrame'

const COLORS = Object.keys(ACCENTS) as AccentColor[]
const schema = z.object({
  name: z.string().trim().min(1, 'Name your wallet, e.g. “Rent fund”').max(60),
  categoryId: z.string().min(1, 'Choose a category'),
  accentColor: z.enum(COLORS as [AccentColor, ...AccentColor[]]),
  targetAmount: z.string(),
  noTarget: z.boolean(),
}).superRefine((v, ctx) => {
  if (v.noTarget) return
  const k = parseMoneyToKobo(v.targetAmount)
  if (!v.targetAmount.trim()) ctx.addIssue({ code: 'custom', path: ['targetAmount'], message: 'Enter a target, or tick “No Targeted Amount”' })
  else if (k === null || k <= 0) ctx.addIssue({ code: 'custom', path: ['targetAmount'], message: 'Enter a valid amount greater than ₦0' })
})
type V = z.infer<typeof schema>

export function WalletFormModal({ open, onOpenChange, wallet, onDelete, step }: { open: boolean; onOpenChange: (o: boolean) => void; wallet?: Wallet | null; onDelete?: () => void; step?: StepMode }) {
  const cats = useCategories()
  const navigate = useNavigate()
  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<V>({ resolver: zodResolver(schema) })
  useEffect(() => {
    if (open) reset({ name: wallet?.name ?? '', categoryId: wallet?.category?.id ?? wallet?.categoryId ?? '', accentColor: wallet?.accentColor ?? 'green', targetAmount: koboToInput(wallet?.targetAmount), noTarget: !!wallet && !wallet.targetAmount })
  }, [open, wallet, reset])

  const save = useApiMutation((v: V) => {
    const body = { name: v.name.trim(), categoryId: v.categoryId, accentColor: v.accentColor, targetAmount: v.noTarget ? null : parseMoneyToKobo(v.targetAmount) }
    return wallet ? api(`/wallets/${wallet.id}`, { method: 'PATCH', body }) : api('/wallets', { method: 'POST', body })
  }, MONEY_KEYS)

  const submit = (andRule: boolean) =>
    handleSubmit((v) =>
      save.mutate(v, {
        onSuccess: (res) => {
          toast.success(wallet ? 'Wallet updated' : 'Wallet created')
          const created = unwrap<Record<string, unknown>>(res)
          const id = (created?.wallet as Wallet | undefined)?.id ?? (created?.id as string | undefined)
          if (step) return step.onSaved(id)
          onOpenChange(false)
          if (andRule && id) navigate(`/split-rules?create=1&walletId=${id}`)
        },
      }),
    )()

  const color = watch('accentColor')
  const noTarget = watch('noTarget')
  const form = (
      <form noValidate className="grid gap-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); submit(false) }}>
        <div className="sm:col-span-2 empty:hidden"><FormError error={save.error} /></div>
        <Input label="Wallet Name *" placeholder="e.g Children school fees" error={errors.name?.message} {...register('name')} />
        <Select label="Select Category" placeholder={cats.isPending ? 'Loading categories…' : 'Select category'} error={errors.categoryId?.message ?? (cats.isError ? 'Could not load categories. Close and try again.' : undefined)} {...register('categoryId')}>
          {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <div className="flex flex-col gap-2">
          <Input label="Budget Target Amount (₦)" inputMode="decimal" placeholder="e.g ₦1,500,000" disabled={noTarget} error={errors.targetAmount?.message} {...register('targetAmount')} />
          <label className="flex items-center gap-2 text-sm font-medium text-label">
            <input type="checkbox" className="size-4 rounded border-field accent-[var(--color-brand)]" {...register('noTarget', { onChange: (e) => e.target.checked && setValue('targetAmount', '') })} />
            No Targeted Amount
          </label>
        </div>
        <Select label="Accent Color" leading={<span className="block size-[31px] rounded-full" style={{ background: ACCENTS[color ?? 'green'].solid }} />} {...register('accentColor')}>
          {COLORS.map((c) => <option key={c} value={c}>{ACCENTS[c].label}</option>)}
        </Select>
      </form>
  )
  if (step) return <StepFrame title={step.title} footer={step.actions({ submit: () => submit(false), pending: save.isPending })}>{form}</StepFrame>
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      decorated
      title={wallet ? 'Edit Wallet' : 'Create New Wallet'}
      footer={
        wallet ? (
          <>
            {onDelete ? <Button variant="secondary" onClick={onDelete}>Delete Wallet</Button> : <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>}
            <Button onClick={() => submit(false)} loading={save.isPending}>Save</Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={() => submit(false)} disabled={save.isPending}>Save</Button>
            <Button onClick={() => submit(true)} loading={save.isPending}>Create Rule</Button>
          </>
        )
      }
    >
      {form}
    </Modal>
  )
}
