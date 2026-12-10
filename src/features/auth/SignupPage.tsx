import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { api } from '../../lib/api'
import { AuthLayout } from './AuthLayout'
import { emailSchema } from './schemas'

const name = (what: string) => z.string().trim().min(1, `Enter your ${what}`).max(50, `${what[0].toUpperCase() + what.slice(1)} is too long`)
const schema = z.object({ firstName: name('first name'), lastName: name('last name'), email: emailSchema })
type Values = z.infer<typeof schema>

/** Step 1 of 3: name + email. The API emails a 6-digit code. */
export function SignupPage() {
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) })
  const signup = useMutation({
    mutationFn: (v: Values) => api('/auth/signup', { method: 'POST', body: v }),
    onSuccess: (_r, v) => navigate('/signup/verify', { state: { email: v.email } }),
  })

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Step 1 of 3 · Tell us who you are"
      footer={<>Already have an account? <Link className="font-medium text-brand hover:underline" to="/login">Sign in</Link></>}
    >
      <form noValidate onSubmit={handleSubmit((v) => signup.mutate(v))} className="flex flex-col gap-4">
        <FormError error={signup.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First name" autoComplete="given-name" error={errors.firstName?.message} {...register('firstName')} />
          <Input label="Last name" autoComplete="family-name" error={errors.lastName?.message} {...register('lastName')} />
        </div>
        <Input label="Email address" type="email" autoComplete="email" placeholder="name@example.com" error={errors.email?.message} {...register('email')} />
        <Button type="submit" size="lg" block loading={signup.isPending}>Continue</Button>
      </form>
    </AuthLayout>
  )
}
