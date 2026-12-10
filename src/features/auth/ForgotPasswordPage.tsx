import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { OtpInput } from '../../components/ui/OtpInput'
import { FormError } from '../../components/ui/FormError'
import { api } from '../../lib/api'
import { AuthActions, AuthLayout, AuthLink } from './AuthLayout'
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
  const codeForm = useForm<{ code: string }>({ resolver: zodResolver(z.object({ code: codeSchema })), defaultValues: { code: '' } })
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

  const footer = <>Remember your password? <AuthLink to="/login">Sign in</AuthLink></>

  if (step === 'email')
    return (
      <AuthLayout title="Forgot password?" subtitle="No worries, we’ll send you a code to reset it." footer={footer}>
        <form noValidate onSubmit={emailForm.handleSubmit((v) => send.mutate(v.email))} className="flex flex-col">
          <div className="flex flex-col gap-4">
            <FormError error={send.error} />
            <Input label="Email" type="email" autoComplete="email" placeholder="Enter your email" error={emailForm.formState.errors.email?.message} {...emailForm.register('email')} />
          </div>
          <AuthActions>
            <Button type="submit" size="lg" block loading={send.isPending}>Confirm</Button>
          </AuthActions>
        </form>
      </AuthLayout>
    )

  if (step === 'code')
    return (
      <AuthLayout title="Please check your email" subtitle={<>We've sent a code to {email}</>} footer={footer}>
        <form noValidate onSubmit={codeForm.handleSubmit((v) => verify.mutate(v.code))} className="flex flex-col gap-4 pt-6">
          <FormError error={verify.error} />
          <OtpInput label="Reset code" value={codeForm.watch('code') ?? ''} error={codeForm.formState.errors.code?.message} {...codeForm.register('code')} />
          <Button type="submit" size="lg" block loading={verify.isPending}>Verify code</Button>
        </form>
      </AuthLayout>
    )

  return (
    <AuthLayout title="Set new password" subtitle="Your new password must be different to previously used passwords." footer={footer}>
      <form noValidate onSubmit={pwForm.handleSubmit((v) => reset.mutate(v))} className="flex flex-col">
        <div className="flex flex-col gap-4">
          <FormError error={reset.error} />
          <Input label="New Password" type="password" autoComplete="new-password" placeholder="******" error={pwForm.formState.errors.newPassword?.message} {...pwForm.register('newPassword')} />
          <PasswordRules value={pwForm.watch('newPassword')} />
          <Input label="Confirm Password" type="password" autoComplete="new-password" placeholder="******" error={pwForm.formState.errors.confirm?.message} {...pwForm.register('confirm')} />
        </div>
        <AuthActions>
          <Button type="submit" size="lg" block loading={reset.isPending}>Reset password</Button>
        </AuthActions>
      </form>
    </AuthLayout>
  )
}
