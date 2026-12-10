import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { api } from '../../lib/api'
import { AuthLayout } from './AuthLayout'
import { PasswordRules } from './PasswordRules'
import { codeSchema, emailSchema, passwordSchema } from './schemas'

type Step = 'email' | 'code' | 'password'

/** Forgot password: email -> reset code -> new password. */
export function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [resetToken, setResetToken] = useState<string | undefined>()
  const navigate = useNavigate()

  const emailForm = useForm<{ email: string }>({ resolver: zodResolver(z.object({ email: emailSchema })) })
  const codeForm = useForm<{ code: string }>({ resolver: zodResolver(z.object({ code: codeSchema })) })
  const pwForm = useForm<{ newPassword: string; confirm: string }>({
    resolver: zodResolver(z.object({ newPassword: passwordSchema, confirm: z.string() }).refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })),
    defaultValues: { newPassword: '', confirm: '' },
  })

  const send = useMutation({ mutationFn: (e: string) => api('/auth/password/forgot', { method: 'POST', body: { email: e } }), onSuccess: (_r, e) => { setEmail(e); setStep('code') } })
  const verify = useMutation({
    mutationFn: (code: string) => api<Record<string, unknown>>('/auth/password/verify-code', { method: 'POST', body: { email, code } }),
    onSuccess: (res) => {
      const d = (res?.data ?? res ?? {}) as Record<string, unknown>
      const t = d.resetToken ?? d.token
      setResetToken(typeof t === 'string' ? t : undefined)
      setStep('password')
    },
  })
  const reset = useMutation({
    mutationFn: (v: { newPassword: string; confirm: string }) =>
      api('/auth/password/reset', { method: 'POST', body: { email, newPassword: v.newPassword, confirmPassword: v.confirm }, token: resetToken }),
    onSuccess: () => { toast.success('Password updated. Sign in with your new password.'); navigate('/login') },
  })

  const footer = <Link className="font-medium text-brand hover:underline" to="/login">Back to sign in</Link>

  if (step === 'email')
    return (
      <AuthLayout title="Reset your password" subtitle="We’ll email you a code to reset it." footer={footer}>
        <form noValidate onSubmit={emailForm.handleSubmit((v) => send.mutate(v.email))} className="flex flex-col gap-4">
          <FormError error={send.error} />
          <Input label="Email address" type="email" autoComplete="email" error={emailForm.formState.errors.email?.message} {...emailForm.register('email')} />
          <Button type="submit" size="lg" block loading={send.isPending}>Send reset code</Button>
        </form>
      </AuthLayout>
    )

  if (step === 'code')
    return (
      <AuthLayout title="Enter reset code" subtitle={<>We sent a code to <strong className="text-ink">{email}</strong>.</>} footer={footer}>
        <form noValidate onSubmit={codeForm.handleSubmit((v) => verify.mutate(v.code))} className="flex flex-col gap-4">
          <FormError error={verify.error} />
          <Input label="Reset code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} error={codeForm.formState.errors.code?.message} {...codeForm.register('code')} />
          <Button type="submit" size="lg" block loading={verify.isPending}>Verify code</Button>
        </form>
      </AuthLayout>
    )

  return (
    <AuthLayout title="Set a new password" footer={footer}>
      <form noValidate onSubmit={pwForm.handleSubmit((v) => reset.mutate(v))} className="flex flex-col gap-4">
        <FormError error={reset.error} />
        <Input label="New password" type="password" autoComplete="new-password" error={pwForm.formState.errors.newPassword?.message} {...pwForm.register('newPassword')} />
        <PasswordRules value={pwForm.watch('newPassword')} />
        <Input label="Confirm new password" type="password" autoComplete="new-password" error={pwForm.formState.errors.confirm?.message} {...pwForm.register('confirm')} />
        <Button type="submit" size="lg" block loading={reset.isPending}>Update password</Button>
      </form>
    </AuthLayout>
  )
}
