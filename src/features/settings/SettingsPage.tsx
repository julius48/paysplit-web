import { zodResolver } from '@hookform/resolvers/zod'
import * as Switch from '@radix-ui/react-switch'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { qk, useApiMutation, useIncome, useMe, useNotificationPrefs, useProfile } from '../../api/hooks'
import type { ChannelPrefs, NotificationPrefs } from '../../api/types'
import { StatusBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Input } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { QueryState, SkeletonRows } from '../../components/ui/States'
import { api, errorMessage } from '../../lib/api'
import { formatDate } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import { pickStr } from '../../lib/pick'
import { PasswordRules } from '../auth/PasswordRules'
import { useAuth } from '../auth/AuthProvider'
import { passwordSchema } from '../auth/schemas'
import { useKycGate } from '../kyc/useKycGate'
import { IncomeModal } from '../rules/IncomeModal'

export function SettingsPage() {
  const [incomeOpen, setIncomeOpen] = useState(false)
  const [signOutOpen, setSignOutOpen] = useState(false)
  const income = useIncome()
  const { signOut } = useAuth()
  const navigate = useNavigate()
  return (
    <>
      <PageHeader title="Profile & Settings" crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Settings' }]} actions={<Button variant="secondary" onClick={() => setSignOutOpen(true)}>Sign out</Button>} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <ProfileCard />
          <Card>
            <CardHeader title="Salary income" action={<Button variant="ghost" size="sm" onClick={() => setIncomeOpen(true)}>{income.data ? 'Edit' : 'Set up'}</Button>} />
            <QueryState query={income} loading={<SkeletonRows rows={1} />}>
              {(inc) => inc ? (
                <dl className="grid grid-cols-3 gap-4 px-5 pb-5 text-sm">
                  <div><dt className="text-muted">Employer</dt><dd className="font-medium">{inc.employerName}</dd></div>
                  <div><dt className="text-muted">Monthly</dt><dd className="font-medium">{formatMoney(inc.monthlyAmount)}</dd></div>
                  <div><dt className="text-muted">Payday</dt><dd className="font-medium">Day {inc.paydayDay}</dd></div>
                </dl>
              ) : <p className="px-5 pb-5 text-sm text-ink-2">Not set yet.</p>}
            </QueryState>
          </Card>
          <ChangePasswordCard />
        </div>
        <NotificationPrefsCard />
      </div>
      <IncomeModal open={incomeOpen} onOpenChange={setIncomeOpen} />
      <Modal open={signOutOpen} onOpenChange={setSignOutOpen} size="sm" title="Sign out of Paysplit?" description="Your rules keep running while you’re signed out."
        footer={<><Button variant="secondary" onClick={() => setSignOutOpen(false)}>Cancel</Button><Button variant="danger" onClick={async () => { await signOut(); navigate('/login') }}>Sign out</Button></>} />
    </>
  )
}

function ProfileCard() {
  const me = useMe()
  const profile = useProfile()
  const gate = useKycGate()
  const schema = z.object({
    firstName: z.string().trim().min(1, 'Enter your first name').max(50),
    lastName: z.string().trim().min(1, 'Enter your last name').max(50),
    phoneNumber: z.string().trim().regex(/^\+?[\d\s-]{7,16}$/, 'Enter a valid phone number').or(z.literal('')),
  })
  type V = z.infer<typeof schema>
  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<V>({ resolver: zodResolver(schema) })
  useEffect(() => { if (me.data) reset({ firstName: me.data.firstName ?? '', lastName: me.data.lastName ?? '', phoneNumber: me.data.phoneNumber ?? pickStr(profile.data, 'phoneNumber', 'user.phoneNumber') ?? '' }) }, [me.data, profile.data, reset])
  const save = useApiMutation((v: V) => api('/users/me', { method: 'PATCH', body: { ...(gate.approved ? {} : { firstName: v.firstName, lastName: v.lastName }), ...(v.phoneNumber ? { phoneNumber: v.phoneNumber.replace(/[\s-]/g, '') } : {}) } }), [qk.me, qk.profile])

  return (
    <Card>
      <CardHeader title="Personal details" action={<StatusBadge status={gate.status} />} />
      <QueryState query={me} loading={<SkeletonRows rows={3} />}>
        {(u) => (
          <form noValidate className="flex flex-col gap-4 px-5 pb-5" onSubmit={handleSubmit((v) => save.mutate(v, { onSuccess: () => toast.success('Profile updated') }))}>
            <FormError error={save.error} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="First name" disabled={gate.approved} hint={gate.approved ? 'Locked after verification' : undefined} error={errors.firstName?.message} {...register('firstName')} />
              <Input label="Last name" disabled={gate.approved} hint={gate.approved ? 'Locked after verification' : undefined} error={errors.lastName?.message} {...register('lastName')} />
            </div>
            <Input label="Email" value={u.email} disabled readOnly hint="Contact support to change your email." />
            <Input label="Phone number" type="tel" autoComplete="tel" error={errors.phoneNumber?.message} {...register('phoneNumber')} />
            <p className="text-xs text-muted">
              Account ID: {pickStr(profile.data, 'accountId', 'user.accountId') ?? '—'} · Member since {formatDate(pickStr(profile.data, 'memberSince', 'user.createdAt') ?? u.createdAt)}
            </p>
            <div><Button type="submit" disabled={!isDirty} loading={save.isPending}>Save changes</Button></div>
          </form>
        )}
      </QueryState>
    </Card>
  )
}

function ChangePasswordCard() {
  const schema = z.object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword: passwordSchema, confirmPassword: z.string() })
    .refine((v) => v.newPassword === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' })
    .refine((v) => v.newPassword !== v.currentPassword, { path: ['newPassword'], message: 'Choose a password you haven’t used here' })
  type V = z.infer<typeof schema>
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<V>({ resolver: zodResolver(schema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } })
  const change = useApiMutation((v: V) => api('/auth/password/change', { method: 'POST', body: v }))
  return (
    <Card>
      <CardHeader title="Security" />
      <form noValidate className="flex flex-col gap-4 px-5 pb-5" onSubmit={handleSubmit((v) => change.mutate(v, { onSuccess: () => { toast.success('Password changed'); reset() } }))}>
        <FormError error={change.error} />
        <Input label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
        <Input label="New password" type="password" autoComplete="new-password" error={errors.newPassword?.message} {...register('newPassword')} />
        <PasswordRules value={watch('newPassword')} />
        <Input label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <div><Button type="submit" loading={change.isPending}>Change password</Button></div>
      </form>
    </Card>
  )
}

const EVENTS: { key: keyof ChannelPrefs; label: string }[] = [
  { key: 'salaryReceived', label: 'Salary received' },
  { key: 'splitCompleted', label: 'Split completed' },
  { key: 'transferUpdates', label: 'Transfer updates' },
  { key: 'accountUpdates', label: 'Account updates' },
]
const CHANNELS: { key: keyof NotificationPrefs; label: string }[] = [
  { key: 'email', label: 'Email' },
  { key: 'push', label: 'Push' },
  { key: 'sms', label: 'SMS' },
]

function NotificationPrefsCard() {
  const q = useNotificationPrefs()
  const update = useApiMutation((body: NotificationPrefs) => api('/users/me/notification-preferences', { method: 'PUT', body: body as Record<string, unknown> }), [qk.notifPrefs])
  return (
    <Card className="self-start">
      <CardHeader title="Notification preferences" />
      <p className="-mt-2 px-5 pb-3 text-sm text-ink-2">Security and legal notices are always sent. These settings never change how your money moves.</p>
      <QueryState query={q} loading={<SkeletonRows rows={4} />}>
        {(prefs) => (
          <div className="flex flex-col gap-6 px-5 pb-5">
            {CHANNELS.map((ch) => (
              <fieldset key={ch.key}>
                <legend className="mb-2 font-medium">{ch.label}</legend>
                <ul className="divide-y divide-line rounded-2xl border border-line">
                  {EVENTS.map((ev) => {
                    const checked = !!prefs[ch.key]?.[ev.key]
                    const id = `pref-${ch.key}-${ev.key}`
                    return (
                      <li key={ev.key} className="flex items-center justify-between px-4 py-3">
                        <label htmlFor={id} className="text-sm">{ev.label}</label>
                        <Switch.Root
                          id={id}
                          checked={checked}
                          onCheckedChange={(v) => update.mutate({ [ch.key]: { [ev.key]: v } }, { onError: (e) => toast.error(errorMessage(e)) })}
                          className="relative h-6 w-11 rounded-full bg-[#c4c7cc] transition-colors data-[state=checked]:bg-brand"
                        >
                          <Switch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
                        </Switch.Root>
                      </li>
                    )
                  })}
                </ul>
              </fieldset>
            ))}
          </div>
        )}
      </QueryState>
    </Card>
  )
}
