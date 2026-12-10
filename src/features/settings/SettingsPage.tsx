import { zodResolver } from '@hookform/resolvers/zod'
import * as Switch from '@radix-ui/react-switch'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { MONEY_KEYS, qk, useApiMutation, useIncome, useMe, useNotificationPrefs, useProfile, useSalaryAccount, useWallets } from '../../api/hooks'
import type { ChannelPrefs, NotificationPrefs } from '../../api/types'
import { Avatar } from '../../components/layout/Avatar'
import { Button } from '../../components/ui/Button'
import { Input, PrefixField, Select } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { Icon } from '../../components/ui/Icon'
import { Modal } from '../../components/ui/Modal'
import { PageBody, PageHeader } from '../../components/ui/PageHeader'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { api, errorMessage } from '../../lib/api'
import { formatMoney, koboToInput, parseMoneyToKobo } from '../../lib/money'
import { pickStr } from '../../lib/pick'
import { PasswordRules } from '../auth/PasswordRules'
import { passwordSchema } from '../auth/schemas'
import { accentOf, WalletIcon } from '../destinations/walletStyle'
import { useKycGate } from '../kyc/useKycGate'
import { ordinal } from '../../lib/ordinal'

const copy = async (text: string, what: string) => {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(`${what} copied`)
  } catch {
    toast.error('Could not copy. Select the text and copy it manually.')
  }
}


/** Figma "Profile & Setting": profile, account and wallets on the left; editable sections on the right. */
export function SettingsPage() {
  return (
    <>
      <PageHeader title="Profile & Setting" crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Profile & Setting' }]} />
      <PageBody className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className="flex w-full shrink-0 flex-col gap-4 lg:w-[420px]">
          <ProfileCard />
          <AccountAndWallets />
          <section aria-labelledby="help-h" className="flex flex-col gap-2.5 rounded-3xl border border-line bg-panel p-2">
            <h2 id="help-h" className="px-5 pt-3 text-lg text-ink">Here to help</h2>
            <div className="flex flex-col gap-5 rounded-[20px] border border-line bg-white p-4">
              <p className="text-sm text-ink-2">Questions about your account? Our support team is available around the clock.</p>
              <button onClick={() => toast.info('Support chat is not connected in this build.')} className="flex items-center gap-1 self-start text-sm text-brand hover:underline">
                Contact support <Icon name="arrow-right-blue-sm" size={14} />
              </button>
            </div>
          </section>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4 rounded-3xl border border-line bg-panel p-2">
          <PersonalDetails />
          <IncomeSection />
          <NotificationsSection />
          <SecuritySection />
        </div>
      </PageBody>
    </>
  )
}

function ProfileCard() {
  const me = useMe()
  const profile = useProfile()
  const input = useRef<HTMLInputElement>(null)
  const upload = useApiMutation((file: File) => {
    const fd = new FormData()
    fd.append('image', file)
    return api('/users/me/profile-image', { method: 'PUT', body: fd })
  }, [qk.me, qk.profile])
  const u = me.data
  const name = [u?.firstName, u?.lastName].filter(Boolean).join(' ')
  const tier = pickStr(profile.data, 'tier', 'kycTier', 'user.tier') ?? (u?.kycStatus === 'approved' ? 'Tier 2' : 'Tier 1')
  const accountId = pickStr(profile.data, 'accountId', 'user.accountId')
  const since = pickStr(profile.data, 'memberSince', 'user.createdAt') ?? u?.createdAt
  const sinceText = since ? new Date(since).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : undefined
  const avatar = pickStr(profile.data, 'avatarUrl', 'profileImageUrl', 'user.avatarUrl') ?? u?.avatarUrl

  const onFile = (f?: File) => {
    if (!f) return
    if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) return toast.error('Use a PNG, JPG or WebP image.')
    if (f.size > 5 * 1024 * 1024) return toast.error('That image is over 5MB. Choose a smaller one.')
    upload.mutate(f, { onSuccess: () => toast.success('Profile photo updated'), onError: (e) => toast.error(errorMessage(e)) })
  }

  if (me.isPending) return <Skeleton className="h-[280px] rounded-[20px]" />
  return (
    <section aria-label="Profile" className="flex flex-col gap-5 rounded-[20px] bg-gradient-to-b from-brand-soft to-transparent p-5">
      <div className="flex items-center gap-5 border-b border-line pb-5">
        <Avatar src={avatar} name={name} size={77} className="border-4 border-white" />
        <div className="min-w-0">
          <p className="truncate text-[28px] text-ink">{name}</p>
          <p className="text-base text-[#727272]">{tier}</p>
        </div>
      </div>
      <dl className="flex flex-col gap-4 text-base">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-sm text-[#727272]">Account ID:</dt>
          <dd className="flex items-center gap-2 text-ink">
            {accountId ?? '-'}
            {accountId && <button onClick={() => copy(accountId, 'Account ID')} aria-label="Copy account ID" className="rounded-md hover:bg-white"><Icon name="copy-black" size={24} /></button>}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3"><dt className="text-sm text-[#727272]">Member since:</dt><dd className="text-ink">{sinceText ?? '-'}</dd></div>
      </dl>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
      <Button variant="outline" loading={upload.isPending} onClick={() => input.current?.click()}>Change profile photo</Button>
    </section>
  )
}

function AccountAndWallets() {
  const acc = useSalaryAccount()
  const wallets = useWallets()
  const a = acc.data
  const number = a?.accountNumber ?? a?.accounts?.[0]?.accountNumber
  return (
    <section aria-labelledby="acct-h" className="flex flex-col gap-2.5 rounded-3xl border border-line bg-panel p-2">
      <h2 id="acct-h" className="px-5 pt-3 text-lg text-ink">Account Details</h2>
      <div className="rounded-[20px] border border-line bg-white p-4">
        {acc.isPending ? <Skeleton className="h-40" /> : number ? (
          <dl className="flex flex-col gap-4">
            <div>
              <div className="flex items-center justify-between">
                <dt className="text-sm text-ink-2">Account Number:</dt>
                <button onClick={() => copy(number, 'Account number')} className="rounded-md p-0.5 hover:bg-panel" aria-label="Copy account number"><Icon name="copy-black" size={24} /></button>
              </div>
              <dd className="font-['DM_Sans'] text-[36px] leading-tight font-medium text-black sm:text-[40px]">{number}</dd>
            </div>
            <div><dt className="text-sm text-ink-2">Account Name:</dt><dd className="text-lg text-black">{a?.accountName ?? a?.accounts?.[0]?.accountName}</dd></div>
            <div><dt className="text-sm text-ink-2">Bank Name:</dt><dd className="text-lg text-black">{a?.bankName ?? 'Providus Bank / PaySplit'}</dd></div>
          </dl>
        ) : (
          <p className="text-sm text-ink-2">Your dedicated account number appears here once your identity is verified. <Link to="/kyc" className="text-brand hover:underline">Complete KYC</Link></p>
        )}
      </div>
      <h2 className="px-5 pt-3 text-lg text-ink">Wallets</h2>
      {wallets.isPending ? <Skeleton className="h-40 rounded-[22px]" /> : (wallets.data ?? []).length === 0 ? (
        <p className="px-5 pb-4 text-sm text-ink-2">No wallet yet. <Link to="/destinations?create=wallet" className="text-brand hover:underline">Create a wallet</Link></p>
      ) : (
        <ul className="flex flex-col pb-10">
          {(wallets.data ?? []).map((w, i) => (
            <li key={w.id} className={i ? '-mt-4' : ''} style={{ zIndex: i }}>
              <Link to={`/destinations/wallets/${w.id}`} className="relative flex h-[87px] items-start gap-2 rounded-[22px] border border-white px-3.5 pt-4" style={{ backgroundImage: `linear-gradient(180deg, ${accentOf(w.accentColor).soft} 0%, #ffffff 100%)` }}>
                <WalletIcon color={w.accentColor} category={w.category?.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{w.name}</span>
                  <span className="block text-xs text-ink-2">{w.category?.name}</span>
                </span>
                <span className="flex items-center gap-2 pt-1.5 text-lg text-ink">{formatMoney(w.balance ?? w.availableBalance)} <Icon name="arrow-right" size={18} /></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const id = `settings-${title.toLowerCase().replace(/\W+/g, '-')}`
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2.5">
      <h2 id={id} className="px-4 pt-2 text-lg text-ink">{title}</h2>
      <div className="rounded-[20px] border border-line bg-white p-3.5">{children}</div>
    </section>
  )
}

function SaveBar({ visible, loading, onReset }: { visible: boolean; loading: boolean; onReset: () => void }) {
  if (!visible) return null
  return (
    <div className="mt-4 flex justify-end gap-3 border-t border-line pt-4">
      <Button variant="secondary" size="sm" onClick={onReset}>Discard</Button>
      <Button type="submit" size="sm" loading={loading}>Save changes</Button>
    </div>
  )
}

const DIAL = [{ value: '+234', label: '+234' }, { value: '+1', label: '+1' }, { value: '+44', label: '+44' }, { value: '+233', label: '+233' }]
const splitPhone = (p?: string | null) => {
  const s = (p ?? '').replace(/\s/g, '')
  const d = DIAL.find((x) => s.startsWith(x.value))
  return d ? { dial: d.value, number: s.slice(d.value.length) } : { dial: '+234', number: s.replace(/^0/, '') }
}

function PersonalDetails() {
  const me = useMe()
  const gate = useKycGate()
  const schema = z.object({
    firstName: z.string().trim().min(1, 'Enter your first name').max(50),
    lastName: z.string().trim().min(1, 'Enter your last name').max(50),
    dial: z.string(),
    phone: z.string().trim().regex(/^[\d\s-]{7,14}$/, 'Enter a valid phone number').or(z.literal('')),
  })
  type V = z.infer<typeof schema>
  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isDirty } } = useForm<V>({ resolver: zodResolver(schema) })
  const load = () => {
    if (!me.data) return
    const ph = splitPhone(me.data.phoneNumber)
    reset({ firstName: me.data.firstName ?? '', lastName: me.data.lastName ?? '', dial: ph.dial, phone: ph.number })
  }
  useEffect(load, [me.data]) // eslint-disable-line react-hooks/exhaustive-deps
  const save = useApiMutation(
    (v: V) => api('/users/me', { method: 'PATCH', body: { ...(gate.approved ? {} : { firstName: v.firstName, lastName: v.lastName }), ...(v.phone ? { phoneNumber: `${v.dial}${v.phone.replace(/[\s-]/g, '')}` } : {}) } }),
    [qk.me, qk.profile],
  )

  return (
    <Group title="Personal details">
      {me.isPending ? <Skeleton className="h-40" /> : me.isError ? <ErrorState error={me.error} onRetry={() => me.refetch()} /> : (
        <form noValidate onSubmit={handleSubmit((v) => save.mutate(v, { onSuccess: () => toast.success('Profile updated') }))}>
          <FormError error={save.error} />
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <Input label="First name" disabled={gate.approved} title={gate.approved ? 'Your name is locked after identity verification' : undefined} error={errors.firstName?.message} {...register('firstName')} />
            <Input label="Last name" disabled={gate.approved} title={gate.approved ? 'Your name is locked after identity verification' : undefined} error={errors.lastName?.message} {...register('lastName')} />
            <Input label="Email address" value={me.data.email ?? ''} disabled readOnly />
            <PrefixField label="Phone Number" type="tel" autoComplete="tel-national" placeholder="345 567 4567" prefixLabel="Country code" prefixValue={watch('dial') ?? '+234'} prefixOptions={DIAL} onPrefixChange={(v) => setValue('dial', v, { shouldDirty: true })} error={errors.phone?.message} {...register('phone')} />
          </div>
          {gate.approved && <p className="mt-3 text-xs text-muted">Your name is locked after identity verification. Contact support to change it.</p>}
          <SaveBar visible={isDirty} loading={save.isPending} onReset={load} />
        </form>
      )}
    </Group>
  )
}

function IncomeSection() {
  const income = useIncome()
  const schema = z.object({
    employerName: z.string().trim().min(1, 'Enter your employer’s name').max(100),
    monthlyAmount: z.string().refine((v) => (parseMoneyToKobo(v) ?? 0) > 0, 'Enter your monthly salary, e.g. 850,000'),
    paydayDay: z.string().min(1, 'Choose a day'),
  })
  type V = z.infer<typeof schema>
  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<V>({ resolver: zodResolver(schema) })
  const load = () => reset({ employerName: income.data?.employerName ?? '', monthlyAmount: koboToInput(income.data?.monthlyAmount), paydayDay: String(income.data?.paydayDay ?? '') })
  useEffect(load, [income.data]) // eslint-disable-line react-hooks/exhaustive-deps
  const save = useApiMutation(
    (v: V) => api('/setup/income', { method: 'PUT', body: { employerName: v.employerName.trim(), monthlyAmount: parseMoneyToKobo(v.monthlyAmount), paydayDay: Number(v.paydayDay) } }),
    [qk.income, qk.rulesSummary, ...MONEY_KEYS],
  )
  return (
    <Group title="Salary Income Source">
      {income.isPending ? <Skeleton className="h-40" /> : (
        <form noValidate onSubmit={handleSubmit((v) => save.mutate(v, { onSuccess: () => toast.success('Income saved') }))}>
          <FormError error={save.error} />
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Input label="Employer" autoComplete="organization" placeholder="e.g Talent Nation" error={errors.employerName?.message} {...register('employerName')} /></div>
            <PrefixField label="Monthly Salary Amount" inputMode="decimal" placeholder="₦850,000" prefixLabel="Currency" prefixValue="NGN" prefixOptions={[{ value: 'NGN', label: 'NGN' }]} error={errors.monthlyAmount?.message} {...register('monthlyAmount')} />
            <Select label="Expected Payday Day of Month" placeholder="Select day" hint="Shorter months use their last day." error={errors.paydayDay?.message} {...register('paydayDay')}>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{ordinal(d)}</option>)}
            </Select>
          </div>
          <SaveBar visible={isDirty} loading={save.isPending} onReset={load} />
        </form>
      )}
    </Group>
  )
}

const EVENTS: { key: keyof ChannelPrefs; label: string }[] = [
  { key: 'salaryReceived', label: 'When my salary arrives in my PaySplit account' },
  { key: 'splitCompleted', label: 'When a salary split completes' },
  { key: 'transferUpdates', label: 'When a transfer to a beneficiary succeeds or fails' },
  { key: 'accountUpdates', label: 'Account and verification updates' },
]
const CHANNELS: { key: keyof NotificationPrefs; label: string }[] = [
  { key: 'push', label: 'Push Notifications' },
  { key: 'sms', label: 'SMS Alerts' },
  { key: 'email', label: 'Email Notifications' },
]

function NotificationsSection() {
  const q = useNotificationPrefs()
  const [channel, setChannel] = useState<keyof NotificationPrefs>('push')
  const update = useApiMutation((body: NotificationPrefs) => api('/users/me/notification-preferences', { method: 'PUT', body: body as Record<string, unknown> }), [qk.notifPrefs])
  return (
    <Group title="Notifications">
      <div role="radiogroup" aria-label="Notification channel" className="mb-4 inline-flex max-w-full overflow-x-auto rounded-[14px] bg-panel p-[3px]">
        {CHANNELS.map((c, i) => {
          const active = c.key === channel
          return (
            <button
              key={c.key}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              onClick={() => setChannel(c.key)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
                e.preventDefault()
                const next = CHANNELS[(i + (e.key === 'ArrowRight' ? 1 : CHANNELS.length - 1)) % CHANNELS.length]
                setChannel(next.key)
                ;(e.currentTarget.parentElement?.children[CHANNELS.indexOf(next)] as HTMLElement | undefined)?.focus()
              }}
              className={`shrink-0 rounded-xl px-3 py-2 text-sm whitespace-nowrap ${active ? 'bg-brand-soft text-brand' : 'text-[#888] hover:text-ink'}`}
            >
              {c.label}
            </button>
          )
        })}
      </div>
      {q.isPending ? <Skeleton className="h-36" /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : (
        <ul className="flex flex-col gap-5">
          {EVENTS.map((ev) => {
            const checked = !!q.data[channel]?.[ev.key]
            const id = `pref-${channel}-${ev.key}`
            return (
              <li key={ev.key} className="flex items-center justify-between gap-4">
                <label htmlFor={id} className="text-base text-ink">{ev.label}</label>
                <Switch.Root
                  id={id}
                  checked={checked}
                  onCheckedChange={(v) => update.mutate({ [channel]: { [ev.key]: v } }, { onError: (e) => toast.error(errorMessage(e)) })}
                  className="relative h-6 w-[41px] shrink-0 rounded-full bg-[#f2f2f2] transition-colors data-[state=checked]:bg-brand"
                >
                  <Switch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[19px]" />
                </Switch.Root>
              </li>
            )
          })}
        </ul>
      )}
      <p className="mt-4 text-xs text-muted">Security and legal notices are always sent. These settings never change how your money moves.</p>
    </Group>
  )
}

function SecuritySection() {
  const profile = useProfile()
  const [open, setOpen] = useState(false)
  const updated = pickStr(profile.data, 'passwordUpdatedAt', 'user.passwordUpdatedAt', 'passwordChangedAt')
  const d = updated ? new Date(updated) : null
  return (
    <Group title="Security">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-base text-ink">Password</p>
          {d && !Number.isNaN(d.getTime()) && <p className="text-sm text-[#727272]">Last updated {d.toLocaleDateString('en-GB').replace(/\//g, '.')}</p>}
        </div>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>Change password</Button>
      </div>
      <ChangePasswordModal open={open} onOpenChange={setOpen} />
    </Group>
  )
}

function ChangePasswordModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const schema = z.object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword: passwordSchema, confirmPassword: z.string() })
    .refine((v) => v.newPassword === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' })
    .refine((v) => v.newPassword !== v.currentPassword, { path: ['newPassword'], message: 'Choose a password you haven’t used here' })
  type V = z.infer<typeof schema>
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<V>({ resolver: zodResolver(schema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } })
  const change = useApiMutation((v: V) => api('/auth/password/change', { method: 'POST', body: v }), [qk.profile])
  useEffect(() => { if (open) { reset(); change.reset() } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      decorated
      title="Change password"
      description="Use at least 8 characters with a mix of letters, numbers and symbols."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" form="pw-form" loading={change.isPending}>Change password</Button></>}
    >
      <form id="pw-form" noValidate className="flex flex-col gap-4" onSubmit={handleSubmit((v) => change.mutate(v, { onSuccess: () => { toast.success('Password changed'); onOpenChange(false) } }))}>
        <FormError error={change.error} />
        <Input label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
        <Input label="New password" type="password" autoComplete="new-password" error={errors.newPassword?.message} {...register('newPassword')} />
        <PasswordRules value={watch('newPassword')} />
        <Input label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
      </form>
    </Modal>
  )
}
