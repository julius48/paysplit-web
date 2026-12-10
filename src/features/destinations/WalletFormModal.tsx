import { zodResolver } from '@hookform/resolvers/zod'
import clsx from 'clsx'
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

const COLORS = Object.keys(ACCENTS) as AccentColor[]
const schema = z.object({
  name: z.string().trim().min(1, 'Name your wallet, e.g. “Rent fund”').max(60),
  categoryId: z.string().min(1, 'Choose a category'),
  accentColor: z.enum(COLORS as [AccentColor, ...AccentColor[]]),
  targetAmount: z.string().refine((v) => v.trim() === '' || (parseMoneyToKobo(v) ?? 0) > 0, 'Enter a valid target greater than ₦0, or leave it empty'),
})
type V = z.infer<typeof schema>

export function WalletFormModal({ open, onOpenChange, wallet }: { open: boolean; onOpenChange: (o: boolean) => void; wallet?: Wallet | null }) {
  const cats = useCategories()
  const navigate = useNavigate()
  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<V>({ resolver: zodResolver(schema) })
  useEffect(() => {
    if (open) reset({ name: wallet?.name ?? '', categoryId: wallet?.category?.id ?? wallet?.categoryId ?? '', accentColor: wallet?.accentColor ?? 'blue', targetAmount: koboToInput(wallet?.targetAmount) })
  }, [open, wallet, reset])

  const save = useApiMutation((v: V) => {
    const body = { name: v.name.trim(), categoryId: v.categoryId, accentColor: v.accentColor, targetAmount: v.targetAmount.trim() ? parseMoneyToKobo(v.targetAmount) : null }
    return wallet ? api(`/wallets/${wallet.id}`, { method: 'PATCH', body }) : api('/wallets', { method: 'POST', body })
  }, MONEY_KEYS)

  const submit = (andRule: boolean) =>
    handleSubmit((v) =>
      save.mutate(v, {
        onSuccess: (res) => {
          toast.success(wallet ? 'Wallet updated' : 'Wallet created')
          onOpenChange(false)
          const created = unwrap<Record<string, unknown>>(res)
          const id = (created?.wallet as Wallet | undefined)?.id ?? (created?.id as string | undefined)
          if (andRule && id) navigate(`/split-rules?create=1&walletId=${id}`)
        },
      }),
    )()

  const color = watch('accentColor')
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={wallet ? 'Edit wallet' : 'Create New Wallet'}
      description="Wallets hold money PaySplit sets aside from your salary. A target is just a goal — it never locks your funds."
      footer={
        <>
          <Button variant="secondary" onClick={() => submit(false)} disabled={save.isPending}>Save Wallet</Button>
          {!wallet && <Button onClick={() => submit(true)} loading={save.isPending}>Save &amp; Create Split Rule</Button>}
          {wallet && <Button onClick={() => submit(false)} loading={save.isPending}>Save changes</Button>}
        </>
      }
    >
      <form noValidate className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); submit(false) }}>
        <FormError error={save.error} />
        <Input label="Wallet name" error={errors.name?.message} {...register('name')} />
        <Select label="Category" placeholder={cats.isPending ? 'Loading categories…' : 'Select a category'} error={errors.categoryId?.message ?? (cats.isError ? 'Could not load categories. Close and try again.' : undefined)} {...register('categoryId')}>
          {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Input label="Target amount" optional inputMode="decimal" prefix="₦" placeholder="1,500,000" error={errors.targetAmount?.message} {...register('targetAmount')} />
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Accent colour</legend>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <label key={c} className={clsx('grid size-9 cursor-pointer place-items-center rounded-full ring-offset-2 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand', ACCENTS[c].solid, color === c && 'ring-2 ring-ink')}>
                <input type="radio" className="sr-only" value={c} checked={color === c} onChange={() => setValue('accentColor', c)} aria-label={c} />
              </label>
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  )
}
