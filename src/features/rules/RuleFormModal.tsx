import { zodResolver } from '@hookform/resolvers/zod'
import clsx from 'clsx'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { MONEY_KEYS, useApiMutation, useBeneficiaries, useRules, useRulesSummary, useWallets } from '../../api/hooks'
import type { SplitRule } from '../../api/types'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { Modal } from '../../components/ui/Modal'
import { api, ApiError } from '../../lib/api'
import { formatMoney, koboToInput, parseMoneyToKobo, percentOf } from '../../lib/money'
import { pickNum } from '../../lib/pick'
import { allocatedByOthers } from './allocation'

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
export function RuleFormModal({ open, onOpenChange, rule, preset }: { open: boolean; onOpenChange: (o: boolean) => void; rule?: SplitRule | null; preset?: RulePreset }) {
  const editing = !!rule
  const wallets = useWallets()
  const bens = useBeneficiaries()
  const rules = useRules()
  const summary = useRulesSummary()
  const salary = pickNum(summary.data, 'monthlySalary', 'salary', 'baseline', 'monthlyIncome') ?? 0
  const [step, setStep] = useState<'form' | 'review'>('form')

  const { register, handleSubmit, watch, reset, setValue, setError, formState: { errors } } = useForm<V>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (!open) return
    setStep('form')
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
      onSuccess: () => { toast.success(editing ? 'Rule updated' : 'Split rule activated'); onOpenChange(false) },
      onError: (e) => {
        setStep('form')
        if (!(e instanceof ApiError)) return
        if (e.code === 'ALLOCATION_EXCEEDS_SALARY' || e.code === 'INVALID_RULE_VALUE') setError('value', { message: e.message })
        if (e.code === 'DESTINATION_HAS_RULE' || e.code === 'DESTINATION_NOT_FOUND') setError('destinationId', { message: e.message })
      },
    })

  const destLabel = options.find((o) => o.id === v.destinationId)?.label

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={editing ? 'Reconfigure split rule' : step === 'review' ? 'Review split rule' : 'Create split rule'}
      description={step === 'review' ? 'Check the details before activating. Nothing moves until your salary arrives.' : 'Tell PaySplit where part of your salary should go each pay cycle.'}
      footer={
        step === 'form' ? (
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" form="rule-form" disabled={overAllocated}>{editing ? 'Review changes' : 'Review rule'}</Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={() => setStep('form')}>Back to edit</Button>
            <Button onClick={handleSubmit(submit)} loading={save.isPending}>{editing ? 'Save rule' : v.status === 'active' ? 'Activate Split Rule' : 'Save as paused'}</Button>
          </>
        )
      }
    >
      {step === 'review' ? (
        <dl className="divide-y divide-line rounded-2xl border border-line">
          {[
            ['Rule name', v.name],
            ['Destination', `${v.destinationType === 'wallet' ? 'Wallet' : 'Beneficiary'} · ${destLabel ?? ''}`],
            ['Allocation', v.method === 'fixed' ? formatMoney(valueKobo) : `${v.value}% of salary (≈ ${formatMoney(valueKobo)})`],
            ['Priority', String(v.priority)],
            ['Status', v.status === 'active' ? 'Active' : 'Paused'],
            ['Salary left after this rule', salary ? formatMoney(after) : 'Set your income to see this'],
          ].map(([k, val]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-3 text-sm"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{val}</dd></div>
          ))}
          <FormError error={save.error} />
        </dl>
      ) : (
        <form id="rule-form" noValidate className="flex flex-col gap-5" onSubmit={handleSubmit(() => setStep('review'))}>
          <FormError error={save.error} />
          <Input label="Rule name" placeholder="e.g. Emergency savings" error={errors.name?.message} {...register('name')} />

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Destination type</legend>
            <div className="grid grid-cols-2 gap-3">
              {([['wallet', 'Move to Wallet'], ['beneficiary', 'Send to Beneficiary']] as const).map(([val, label]) => (
                <Choice key={val} checked={v.destinationType === val} label={label} onSelect={() => { setValue('destinationType', val); setValue('destinationId', '') }} name="destinationType" disabled={editing} />
              ))}
            </div>
          </fieldset>

          <Select label={v.destinationType === 'wallet' ? 'Wallet' : 'Beneficiary'} placeholder={options.length ? 'Select…' : `No ${v.destinationType === 'wallet' ? 'wallets' : 'beneficiaries'} yet — create one first`} disabled={editing} error={errors.destinationId?.message} hint="Each wallet or beneficiary can have only one rule." {...register('destinationId')}>
            {options.map((o) => <option key={o.id} value={o.id} disabled={takenIds.has(o.id)}>{o.label}{takenIds.has(o.id) ? ' (already has a rule)' : ''}</option>)}
          </Select>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Allocation method</legend>
            <div className="grid grid-cols-2 gap-3">
              {([['fixed', 'Fixed Amount (₦)'], ['percentage', 'Percentage (%)']] as const).map(([val, label]) => (
                <Choice key={val} checked={v.method === val} label={label} onSelect={() => { setValue('method', val); setValue('value', '') }} name="method" />
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={v.method === 'fixed' ? 'Amount' : 'Percentage of salary'}
              inputMode="decimal"
              prefix={v.method === 'fixed' ? '₦' : undefined}
              placeholder={v.method === 'fixed' ? '50,000' : '10'}
              error={errors.value?.message}
              hint={v.method === 'percentage' && salary ? `≈ ${formatMoney(valueKobo)} of ${formatMoney(salary)}` : undefined}
              {...register('value')}
            />
            <Input label="Priority" type="number" min={1} max={100} hint="1 runs first. Equal priorities run oldest first." error={errors.priority?.message} {...register('priority')} />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-[var(--color-brand)]" checked={v.status === 'active'} onChange={(e) => setValue('status', e.target.checked ? 'active' : 'paused')} />
            Active — include this rule in the next split
          </label>

          <AllocationMeter salary={salary} others={others} thisRule={v.status === 'active' ? valueKobo : 0} />
        </form>
      )}
    </Modal>
  )
}

function Choice({ checked, label, onSelect, name, disabled }: { checked: boolean; label: string; onSelect: () => void; name: string; disabled?: boolean }) {
  return (
    <label className={clsx('flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand', checked ? 'border-brand bg-brand-soft font-medium' : 'border-line', disabled && 'cursor-not-allowed opacity-60')}>
      <input type="radio" name={name} checked={checked} onChange={onSelect} disabled={disabled} className="accent-[var(--color-brand)]" />
      {label}
    </label>
  )
}

/** Live budget: other rules + this rule vs salary. Red and blocking when it would over-allocate. */
function AllocationMeter({ salary, others, thisRule }: { salary: number; others: number; thisRule: number }) {
  if (!salary) return <p className="rounded-xl bg-warning-soft px-4 py-3 text-sm text-ink-2">Set your monthly salary on the Split Rules page so we can check this rule fits.</p>
  const over = others + thisRule > salary
  const pctOthers = Math.min(100, (others / salary) * 100)
  const pctThis = Math.min(100 - pctOthers, (thisRule / salary) * 100)
  return (
    <div className={clsx('rounded-2xl border p-4', over ? 'border-danger bg-danger-soft' : 'border-line bg-canvas')} aria-live="polite">
      <div className="flex h-2.5 overflow-hidden rounded-full bg-white" aria-hidden>
        <div className="bg-ink" style={{ width: `${pctOthers}%` }} />
        <div className={over ? 'bg-danger' : 'bg-brand-accent'} style={{ width: `${pctThis}%` }} />
      </div>
      <p className={clsx('mt-3 text-sm', over ? 'font-medium text-danger' : 'text-ink-2')}>
        {over
          ? `This would over-allocate your salary by ${formatMoney(others + thisRule - salary)}. Lower the amount or pause another rule.`
          : `Other rules: ${formatMoney(others)} · This rule: ${formatMoney(thisRule)} · Left in salary account: ${formatMoney(salary - others - thisRule)}`}
      </p>
    </div>
  )
}
