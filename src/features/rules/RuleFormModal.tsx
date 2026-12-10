import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { MONEY_KEYS, useApiMutation, useBeneficiaries, useRules, useWallets } from '../../api/hooks'
import type { SplitRule } from '../../api/types'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { Icon } from '../../components/ui/Icon'
import { RadioCard } from '../../components/ui/RadioCard'
import { Segmented } from '../../components/ui/Segmented'
import { Modal } from '../../components/ui/Modal'
import { api, ApiError } from '../../lib/api'
import { formatMoney, koboToInput, parseMoneyToKobo, percentOf } from '../../lib/money'
import { useSalaryBaseline } from './useSalaryBaseline'
import { allocatedByOthers } from './allocation'
import { StepFrame, type StepMode } from '../setup/StepFrame'

export interface RulePreset {
  destinationType?: 'wallet' | 'beneficiary'
  destinationId?: string
}

const schema = z
  .object({
    name: z.string().trim().min(1, 'Give the rule a name, e.g. “Mum’s upkeep”').max(80, 'Keep the name under 80 characters'),
    destinationType: z.enum(['wallet', 'beneficiary']),
    destinationId: z.string().min(1, 'Choose where the money goes'),
    method: z.enum(['fixed', 'percentage']),
    value: z.string().trim().min(1, 'Enter an amount'),
    priority: z.coerce.number({ message: 'Enter a priority' }).int('Use a whole number').min(1, 'Priority must be between 1 and 100').max(100, 'Priority must be between 1 and 100'),
    status: z.enum(['active', 'paused']),
  })
  .superRefine((v, ctx) => {
    if (v.method === 'fixed') {
      const k = parseMoneyToKobo(v.value)
      if (k === null || k <= 0) ctx.addIssue({ code: 'custom', path: ['value'], message: 'Enter a valid amount greater than ₦0, up to 2 decimal places' })
    } else {
      const p = Number(v.value)
      if (!/^\d+(\.\d{1,2})?$/.test(v.value) || p <= 0 || p > 100) ctx.addIssue({ code: 'custom', path: ['value'], message: 'Enter a percentage between 0.01 and 100' })
    }
  })
type V = z.input<typeof schema>

/** Create / edit a split rule. Over-allocation is checked live against salary minus other active rules. */
export function RuleFormModal({ open, onOpenChange, rule, preset, step }: { open: boolean; onOpenChange: (o: boolean) => void; rule?: SplitRule | null; preset?: RulePreset; step?: StepMode }) {
  const editing = !!rule
  const wallets = useWallets()
  const bens = useBeneficiaries()
  const rules = useRules()
  const { salary } = useSalaryBaseline()

  const { register, handleSubmit, watch, reset, setValue, setError, formState: { errors } } = useForm<V>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (!open) return
    const nextPriority = Math.min(100, (rules.data ?? []).reduce((m, r) => Math.max(m, r.priority), 0) + 1)
    reset(
      rule
        ? {
            name: rule.name,
            destinationType: rule.destinationType,
            destinationId: (rule.destinationType === 'wallet' ? rule.walletId ?? rule.wallet?.id : rule.beneficiaryId ?? rule.beneficiary?.id) ?? '',
            method: rule.method,
            value: rule.method === 'fixed' ? koboToInput(rule.value) : String(rule.value),
            priority: rule.priority,
            status: rule.status === 'paused' ? 'paused' : 'active',
          }
        : { name: '', destinationType: preset?.destinationType ?? 'wallet', destinationId: preset?.destinationId ?? '', method: 'fixed', value: '', priority: nextPriority || 1, status: 'active' },
    )
  }, [open, rule, preset, reset, rules.data])

  const v = watch()
  const takenIds = useMemo(() => new Set((rules.data ?? []).filter((r) => r.id !== rule?.id).flatMap((r) => [r.walletId, r.beneficiaryId, r.wallet?.id, r.beneficiary?.id]).filter(Boolean)), [rules.data, rule])
  const options = v.destinationType === 'wallet'
    ? (wallets.data ?? []).map((w) => ({ id: w.id, label: w.name }))
    : (bens.data ?? []).map((b) => ({ id: b.id, label: `${b.accountName ?? b.name ?? 'Beneficiary'} · ${b.bankName ?? ''}` }))

  const valueKobo = v.method === 'fixed' ? parseMoneyToKobo(v.value ?? '') ?? 0 : percentOf(salary, Number(v.value) || 0)
  const others = allocatedByOthers(rules.data ?? [], salary, rule?.id)
  const after = salary - others - (v.status === 'active' ? valueKobo : 0)
  const overAllocated = salary > 0 && v.status === 'active' && after < 0

  const save = useApiMutation((body: Record<string, unknown>) => (editing ? api(`/split-rules/${rule!.id}`, { method: 'PATCH', body }) : api('/split-rules', { method: 'POST', body })), MONEY_KEYS)

  const toBody = (x: V) => ({
    name: String(x.name).trim(),
    priority: Number(x.priority),
    destinationType: x.destinationType,
    ...(x.destinationType === 'wallet' ? { walletId: x.destinationId } : { beneficiaryId: x.destinationId }),
    method: x.method,
    value: x.method === 'fixed' ? parseMoneyToKobo(String(x.value)) : Number(x.value),
    status: x.status,
  })

  const submit = (x: V) =>
    save.mutate(toBody(x), {
      onSuccess: () => { toast.success(editing ? 'Rule updated' : 'Split rule activated'); if (step) step.onSaved(); else onOpenChange(false) },
      onError: (e) => {
            if (!(e instanceof ApiError)) return
        if (e.code === 'ALLOCATION_EXCEEDS_SALARY' || e.code === 'INVALID_RULE_VALUE') setError('value', { message: e.message })
        if (e.code === 'DESTINATION_HAS_RULE' || e.code === 'DESTINATION_NOT_FOUND') setError('destinationId', { message: e.message })
      },
    })

  const form = (
      <form id="rule-form" noValidate className="flex flex-col gap-5" onSubmit={handleSubmit(submit)}>
        <FormError error={save.error} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Rule Name *" placeholder="e.g Payment for gbese" error={errors.name?.message} {...register('name')} />
          <Select label="Priority" error={errors.priority?.message} {...register('priority')}>
            {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
          </Select>
        </div>

        <fieldset className="flex min-w-0 flex-col gap-1.5">
          <legend className="mb-1.5 text-sm leading-5 font-medium text-label">Destination Type *</legend>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <RadioCard name="destinationType" checked={v.destinationType === 'wallet'} disabled={editing} onSelect={() => { setValue('destinationType', 'wallet'); setValue('destinationId', '') }} icon={<Icon name="wallet-bold" size={24} />} title="Move to Wallet" caption="Internal budget, savings account." />
            <RadioCard name="destinationType" checked={v.destinationType === 'beneficiary'} disabled={editing} onSelect={() => { setValue('destinationType', 'beneficiary'); setValue('destinationId', '') }} icon={<Icon name="people-bold" size={24} />} title="Send to Beneficiary" caption="External bank payout" />
          </div>
        </fieldset>

        <Select
          label={v.destinationType === 'wallet' ? 'Select Wallet *' : 'Select Beneficiary *'}
          placeholder={options.length ? (v.destinationType === 'wallet' ? 'Select wallet' : 'Select beneficiary') : `No ${v.destinationType === 'wallet' ? 'wallets' : 'beneficiaries'} yet, create one first`}
          disabled={editing}
          error={errors.destinationId?.message}
          {...register('destinationId')}
        >
          {options.map((o) => <option key={o.id} value={o.id} disabled={takenIds.has(o.id)}>{o.label}{takenIds.has(o.id) ? ' (already has a rule)' : ''}</option>)}
        </Select>

        <div className="flex flex-col gap-1.5">
          <span id="method-label" className="text-sm leading-5 font-medium text-label">Allocation Method &amp; Value *</span>
          <Segmented label="Allocation method" value={v.method} onChange={(m) => { setValue('method', m); setValue('value', '') }} options={[{ value: 'fixed', label: 'Fix Amount (₦)' }, { value: 'percentage', label: 'Percentage (%)' }]} />
          <Input
            label={v.method === 'fixed' ? 'Amount' : 'Percentage of salary'}
            hideLabel
            inputMode="decimal"
            placeholder={v.method === 'fixed' ? 'e.g ₦30,000' : 'e.g 10%'}
            error={errors.value?.message ?? (overAllocated ? `This would over-allocate your salary by ${formatMoney(-after)}. Lower the amount or pause another rule.` : undefined)}
            hint={v.method === 'percentage' && salary && valueKobo ? `≈ ${formatMoney(valueKobo)} of ${formatMoney(salary)}` : undefined}
            {...register('value')}
          />
        </div>
      </form>
  )
  if (step) return <StepFrame title={step.title} footer={step.actions({ submit: () => void handleSubmit(submit)(), pending: save.isPending, disabled: overAllocated })}>{form}</StepFrame>
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      decorated
      title={editing ? 'Reconfigure Split Rule' : 'Create Split Rule'}
      description="Configure automatic distribution of incoming funds according"
      footer={
        <Button type="submit" form="rule-form" loading={save.isPending} disabled={overAllocated}>
          {editing ? 'Save Split Rule' : 'Activate Split Rule'}
        </Button>
      }
    >
      {form}
    </Modal>
  )
}
