import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { OtpInput } from '../../components/ui/OtpInput'
import { FormError } from '../../components/ui/FormError'
import { api } from '../../lib/api'
import { AuthLayout } from './AuthLayout'
import { codeSchema } from './schemas'

const schema = z.object({ code: codeSchema })
const RESEND_SECONDS = 60

/** Step 2 of 3. The setup token it returns is kept in router state only (never persisted). */
export function VerifyEmailPage() {
  const state = useLocation().state as { email?: string; resumed?: boolean } | null
  const navigate = useNavigate()
  const email = state?.email
  const [cooldown, setCooldown] = useState(RESEND_SECONDS)
  const { register, handleSubmit, watch, formState: { errors } } = useForm<{ code: string }>({ resolver: zodResolver(schema), defaultValues: { code: '' } })

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const verify = useMutation({
    mutationFn: (code: string) => api<Record<string, unknown>>('/auth/email/verify', { method: 'POST', body: { email, code } }),
    onSuccess: (res) => {
      const d = (res.data ?? res) as Record<string, unknown>
      navigate('/signup/password', { replace: true, state: { setupToken: d.setupToken ?? d.token, email } })
    },
  })
  const resend = useMutation({
    mutationFn: () => api('/auth/email/resend', { method: 'POST', body: { email } }),
    onSuccess: () => setCooldown(RESEND_SECONDS),
  })

  if (!email) return <Navigate to="/signup" replace />

  return (
    <AuthLayout title="Please check your email" subtitle={<>{state?.resumed ? 'Your sign-up is not finished. ' : ''}We've sent a code to {email}</>}>
      <form noValidate onSubmit={handleSubmit((v) => verify.mutate(v.code))} className="flex flex-col gap-4 pt-6">
        <FormError error={verify.error} />
        <div className="flex flex-col gap-3">
          <OtpInput label="Verification code" value={watch('code') ?? ''} error={errors.code?.message} {...register('code')} />
          <p className="text-center text-sm leading-5 text-[#475467]" aria-live="polite">
            Didn’t get a code?{' '}
            {cooldown > 0 ? (
              <span>Resend in {cooldown}s.</span>
            ) : (
              <><button type="button" className="underline hover:text-ink" onClick={() => resend.mutate()} disabled={resend.isPending}>Click to resend</button>.</>
            )}
            {resend.isSuccess && cooldown > 0 && <span className="mt-1 block text-success">A new code is on its way.</span>}
            {resend.error && <span className="mt-1 block text-danger">{(resend.error as Error).message}</span>}
          </p>
        </div>
        <Button type="submit" size="lg" block loading={verify.isPending}>Verify email</Button>
      </form>
    </AuthLayout>
  )
}
