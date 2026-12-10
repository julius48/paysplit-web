import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { Icon } from '../../components/ui/Icon'
import { api, ApiError } from '../../lib/api'
import { AuthActions, AuthLayout, AuthLink } from './AuthLayout'
import { extractToken, useAuth } from './AuthProvider'
import { emailSchema } from './schemas'

const schema = z.object({ email: emailSchema, password: z.string().min(1, 'Enter your password'), rememberMe: z.boolean() })
type Values = z.infer<typeof schema>

export function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const [show, setShow] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '', rememberMe: false } })

  const login = useMutation({
    mutationFn: (v: Values) => api('/auth/login', { method: 'POST', body: v }),
    onSuccess: (res, v) => {
      const token = extractToken(res)
      if (!token) throw new ApiError(500, 'Sign-in succeeded but no session was returned. Please try again.')
      signIn(token, v.rememberMe)
      navigate(from, { replace: true })
    },
    onError: (err, v) => {
      // Signup never finished: the API has just emailed a fresh code, so continue verification.
      if (err instanceof ApiError && err.code === 'ACCOUNT_SETUP_INCOMPLETE') navigate('/signup/verify', { state: { email: v.email, resumed: true } })
    },
  })

  return (
    <AuthLayout
      title="Welcome back!"
      subtitle="Please enter your details, to log in to your account"
      footer={<>Don’t have an account? <AuthLink to="/signup">Create One</AuthLink></>}
    >
      <form noValidate onSubmit={handleSubmit((v) => login.mutate(v))} className="flex flex-col">
        <div className="flex flex-col gap-4">
          <FormError error={login.error instanceof ApiError && login.error.code === 'ACCOUNT_SETUP_INCOMPLETE' ? null : login.error} />
          <Input label="Email" type="email" autoComplete="email" placeholder="Enter your email" error={errors.email?.message} {...register('email')} />
          <div className="relative">
            <Input label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="******" error={errors.password?.message} className="pr-12" {...register('password')} />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-[44px] right-3 rounded-lg p-1 hover:bg-panel" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
              <Icon name="eye-field" size={24} className={show ? 'opacity-50' : undefined} />
            </button>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between gap-3 text-sm leading-5 font-medium">
          <label className="flex items-center gap-2 text-label">
            <input type="checkbox" className="size-4 rounded border-field accent-[var(--color-brand)]" {...register('rememberMe')} />
            Remember for 30 days
          </label>
          <Link to="/forgot-password" className="text-brand hover:underline">Forgot password</Link>
        </div>
        <AuthActions>
          <Button type="submit" size="lg" block loading={login.isPending}>Confirm</Button>
        </AuthActions>
      </form>
    </AuthLayout>
  )
}
