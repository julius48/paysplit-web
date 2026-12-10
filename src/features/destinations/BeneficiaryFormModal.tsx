import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { MONEY_KEYS, useApiMutation, useBanks, useCategories } from '../../api/hooks'
import { Button } from '../../components/ui/Button'
import { Input, Select, Textarea } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { Modal } from '../../components/ui/Modal'
import { api, errorMessage } from '../../lib/api'
import { unwrap } from '../../lib/list'
import { pickStr } from '../../lib/pick'

const schema = z.object({
  bankCode: z.string().min(1, 'Choose the bank'),
  accountNumber: z.string().trim().regex(/^\d{10}$/, 'Account numbers are 10 digits'),
  categoryId: z.string().min(1, 'Choose a category'),
  narration: z.string().max(100, 'Keep the narration under 100 characters').optional(),
})
type V = z.infer<typeof schema>

/** Add a recipient. The account name is looked up from the bank before saving (PRD FR-12). */
export function BeneficiaryFormModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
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
          onOpenChange(false)
          const r = unwrap<Record<string, unknown>>(res)
          const id = (r?.beneficiary as { id?: string } | undefined)?.id ?? (r?.id as string | undefined)
          if (andRule && id) navigate(`/split-rules?create=1&beneficiaryId=${id}`)
        },
      }),
    )()

  const canSave = !!accountName && !resolve.isPending
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Add Recipient / Beneficiary"
      description="Saving a beneficiary doesn’t send any money. Transfers only happen through your split rules."
      footer={
        <>
          <Button variant="secondary" disabled={!canSave} onClick={() => submit(false)} loading={save.isPending}>Save Beneficiary</Button>
          <Button disabled={!canSave} onClick={() => submit(true)} loading={save.isPending}>Save &amp; Create Split Rule</Button>
        </>
      }
    >
      <form noValidate className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); submit(false) }}>
        <FormError error={save.error} />
        <Select label="Bank name" placeholder={banks.isPending ? 'Loading banks…' : 'Select bank'} error={errors.bankCode?.message ?? (banks.isError ? 'Could not load banks. Close and try again.' : undefined)} {...register('bankCode')}>
          {banks.data?.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
        </Select>
        <Input label="Account number" inputMode="numeric" maxLength={10} autoComplete="off" error={errors.accountNumber?.message} {...register('accountNumber')} />
        <div aria-live="polite" className="min-h-6 text-sm">
          {resolve.isPending && <span className="flex items-center gap-2 text-muted"><Loader2 className="size-4 animate-spin" aria-hidden /> Checking account…</span>}
          {accountName && <span className="flex items-center gap-2 font-medium text-success"><CheckCircle2 className="size-4" aria-hidden /> {accountName}</span>}
          {resolve.isError && <span className="text-danger">{errorMessage(resolve.error)}</span>}
        </div>
        <Select label="Category" placeholder="Select a category" error={errors.categoryId?.message} {...register('categoryId')}>
          {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Textarea label="Narration" optional placeholder="e.g. Monthly upkeep" error={errors.narration?.message} {...register('narration')} />
      </form>
    </Modal>
  )
}
