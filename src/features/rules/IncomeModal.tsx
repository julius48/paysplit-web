import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { MONEY_KEYS, qk, useApiMutation, useIncome } from '../../api/hooks'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { Modal } from '../../components/ui/Modal'
import { api } from '../../lib/api'
import { koboToInput, parseMoneyToKobo } from '../../lib/money'

const schema = z.object({
  employerName: z.string().trim().min(1, 'Enter your employer’s name').max(100),
  monthlyAmount: z.string().refine((v) => (parseMoneyToKobo(v) ?? 0) > 0, 'Enter your monthly salary, e.g. 850,000'),
  paydayDay: z.coerce.number({ message: 'Choose a day' }).int().min(1, 'Pick a day from 1 to 31').max(31, 'Pick a day from 1 to 31'),
})
type V = z.input<typeof schema>

/** Income source: employer, expected monthly salary and payday (1–31; 31 = last day of short months). */
export function IncomeModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const income = useIncome()
  const { register, handleSubmit, reset, formState: { errors } } = useForm<V>({ resolver: zodResolver(schema) })
  useEffect(() => {
    if (open) reset({ employerName: income.data?.employerName ?? '', monthlyAmount: koboToInput(income.data?.monthlyAmount), paydayDay: income.data?.paydayDay ?? 25 })
  }, [open, income.data, reset])

  const save = useApiMutation(
    (v: V) => api('/setup/income', { method: 'PUT', body: { employerName: String(v.employerName).trim(), monthlyAmount: parseMoneyToKobo(String(v.monthlyAmount)), paydayDay: Number(v.paydayDay) } }),
    [qk.income, qk.rulesSummary, ...MONEY_KEYS],
  )

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Salary income" description="This is the baseline your split rules are checked against. The payday is an estimate — splits only run once salary actually arrives.">
      <form id="income-form" noValidate className="flex flex-col gap-4" onSubmit={handleSubmit((v) => save.mutate(v, { onSuccess: () => { toast.success('Income saved'); onOpenChange(false) } }))}>
        <FormError error={save.error} />
        <Input label="Employer name" autoComplete="organization" error={errors.employerName?.message} {...register('employerName')} />
        <Input label="Monthly salary" inputMode="decimal" prefix="₦" error={errors.monthlyAmount?.message} {...register('monthlyAmount')} />
        <Input label="Expected payday (day of month)" type="number" min={1} max={31} hint="If the month is shorter, we use its last day." error={errors.paydayDay?.message} {...register('paydayDay')} />
      </form>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button type="submit" form="income-form" loading={save.isPending}>Save income</Button>
      </div>
    </Modal>
  )
}
