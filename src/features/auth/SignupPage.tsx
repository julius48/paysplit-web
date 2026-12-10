import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { api } from '../../lib/api'
import { AuthActions, AuthLayout, AuthLink } from './AuthLayout'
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
      title="Create an account"
      subtitle="Enter your email to create account"
      footer={<>Already have an account?&nbsp; <AuthLink to="/login">Sign in</AuthLink></>}
    >
      <form noValidate onSubmit={handleSubmit((v) => signup.mutate(v))} className="flex flex-col">
        <div className="flex flex-col gap-4">
          <FormError error={signup.error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="First Name" autoComplete="given-name" placeholder="Enter first name" error={errors.firstName?.message} {...register('firstName')} />
            <Input label="Last Name" autoComplete="family-name" placeholder="Enter last name" error={errors.lastName?.message} {...register('lastName')} />
          </div>
          {/* Figma says "Email or phone number"; the API signs up by email only. */}
          <Input label="Email" type="email" autoComplete="email" placeholder="Enter your email" error={errors.email?.message} {...register('email')} />
        </div>
        <AuthActions>
          <Button type="submit" size="lg" block loading={signup.isPending}>Confirm</Button>
        </AuthActions>
      </form>
    </AuthLayout>
  )
}
