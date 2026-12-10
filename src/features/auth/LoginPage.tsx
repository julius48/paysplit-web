import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { api, ApiError } from '../../lib/api'
import { AuthLayout } from './AuthLayout'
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
      title="Welcome back"
      subtitle="Sign in to manage your salary splits."
      footer={<>New to PaySplit? <Link className="font-medium text-brand hover:underline" to="/signup">Create an account</Link></>}
    >
      <form noValidate onSubmit={handleSubmit((v) => login.mutate(v))} className="flex flex-col gap-4">
        <FormError error={login.error instanceof ApiError && login.error.code === 'ACCOUNT_SETUP_INCOMPLETE' ? null : login.error} />
        <Input label="Email address" type="email" autoComplete="email" placeholder="name@example.com" error={errors.email?.message} {...register('email')} />
        <div className="relative">
          <Input label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" error={errors.password?.message} className="pr-12" {...register('password')} />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-[34px] right-2 rounded-lg p-2 text-muted hover:text-ink" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
            {show ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
          </button>
        </div>
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-ink-2">
            <input type="checkbox" className="size-5 accent-[var(--color-brand)]" {...register('rememberMe')} />
            Remember me for 30 days
          </label>
          <Link to="/forgot-password" className="font-medium text-brand hover:underline">Forgot password?</Link>
        </div>
        <Button type="submit" size="lg" block loading={login.isPending}>Sign in</Button>
      </form>
    </AuthLayout>
  )
}
