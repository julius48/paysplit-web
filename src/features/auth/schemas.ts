import { z } from 'zod'

export const emailSchema = z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address, like name@example.com')

export const PASSWORD_RULES = [
  { test: (s: string) => s.length >= 8, label: 'At least 8 characters' },
  { test: (s: string) => /[A-Z]/.test(s), label: 'An uppercase letter' },
  { test: (s: string) => /[a-z]/.test(s), label: 'A lowercase letter' },
  { test: (s: string) => /\d/.test(s), label: 'A number' },
  { test: (s: string) => /[^A-Za-z0-9]/.test(s), label: 'A special character' },
]

export const passwordSchema = z
  .string()
  .min(1, 'Create a password')
  .refine((s) => PASSWORD_RULES.every((r) => r.test(s)), 'Your password does not meet all the requirements below')

export const newPasswordForm = z
  .object({ password: passwordSchema, confirmPassword: z.string().min(1, 'Confirm your password') })
  .refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' })

export const codeSchema = z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code from your email')
