import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import type { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { api, ApiError } from '../../lib/api'
import { AuthActions, AuthLayout } from './AuthLayout'
import { extractToken, useAuth } from './AuthProvider'
import { PasswordRules } from './PasswordRules'
import { newPasswordForm } from './schemas'

type Values = z.infer<typeof newPasswordForm>

export function SetPasswordPage() {
  const state = useLocation().state as { setupToken?: string; email?: string } | null
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const { register, handleSubmit, watch, formState: { errors } } = useForm<Values>({ resolver: zodResolver(newPasswordForm), defaultValues: { password: '', confirmPassword: '' } })

  const setPassword = useMutation({
    mutationFn: (v: Values) => api('/auth/password/set', { method: 'POST', body: v, token: state?.setupToken }),
    onSuccess: (res) => {
      const token = extractToken(res)
      if (!token) throw new ApiError(500, 'Your password was saved, but we could not sign you in. Please sign in.')
      signIn(token)
      navigate('/', { replace: true, state: { welcome: true } })
    },
  })

  if (!state?.setupToken) return <Navigate to="/signup" replace />

  return (
    <AuthLayout title="Set your password" subtitle="Create a password to secure your account">
      <form noValidate onSubmit={handleSubmit((v) => setPassword.mutate(v))} className="flex flex-col">
        <div className="flex flex-col gap-4">
          <FormError error={setPassword.error} />
          <Input label="Password" type="password" autoComplete="new-password" placeholder="******" error={errors.password?.message} {...register('password')} />
          <PasswordRules value={watch('password')} />
          <Input label="Confirm Password" type="password" autoComplete="new-password" placeholder="******" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        </div>
        <AuthActions>
          <Button type="submit" size="lg" block loading={setPassword.isPending}>Confirm</Button>
        </AuthActions>
      </form>
    </AuthLayout>
  )
}
