import clsx from 'clsx'
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'

interface FieldShellProps {
  label: string
  error?: string
  hint?: ReactNode
  id: string
  children: ReactNode
  optional?: boolean
}

/** Label + control + hint/error, wired with aria-describedby so screen readers announce both. */
function FieldShell({ label, error, hint, id, children, optional }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

const controlClass = (error?: string) =>
  clsx(
    'h-12 w-full rounded-xl border bg-white px-4 text-[15px] text-ink placeholder:text-muted/80 transition-colors',
    'focus:outline-none focus-visible:outline-3 focus-visible:outline-brand focus-visible:outline-offset-0',
    'disabled:bg-canvas disabled:text-muted',
    error ? 'border-danger' : 'border-line hover:border-ink/30',
  )

const describedBy = (id: string, error?: string, hint?: ReactNode) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label: string
  error?: string
  hint?: ReactNode
  optional?: boolean
  prefix?: ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, error, hint, optional, id, className, prefix, ...rest }, ref) {
  const autoId = useId()
  const fid = id ?? autoId
  return (
    <FieldShell label={label} error={error} hint={hint} id={fid} optional={optional}>
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted">{prefix}</span>}
        <input
          ref={ref}
          id={fid}
          aria-invalid={!!error || undefined}
          aria-describedby={describedBy(fid, error, hint)}
          className={clsx(controlClass(error), prefix && 'pl-9', className)}
          {...rest}
        />
      </div>
    </FieldShell>
  )
})

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  error?: string
  hint?: ReactNode
  optional?: boolean
  placeholder?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ label, error, hint, optional, id, className, placeholder, children, ...rest }, ref) {
  const autoId = useId()
  const fid = id ?? autoId
  return (
    <FieldShell label={label} error={error} hint={hint} id={fid} optional={optional}>
      <select
        ref={ref}
        id={fid}
        aria-invalid={!!error || undefined}
        aria-describedby={describedBy(fid, error, hint)}
        className={clsx(controlClass(error), 'appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%2716%27%20height%3D%2716%27%20fill%3D%27none%27%20stroke%3D%27%23171918%27%20stroke-width%3D%271.5%27%3E%3Cpath%20d%3D%27m4%206%204%204%204-4%27/%3E%3C/svg%3E")] bg-[length:16px] bg-[right_1rem_center] bg-no-repeat pr-10', className)}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {children}
      </select>
    </FieldShell>
  )
})

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  error?: string
  hint?: ReactNode
  optional?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ label, error, hint, optional, id, className, ...rest }, ref) {
  const autoId = useId()
  const fid = id ?? autoId
  return (
    <FieldShell label={label} error={error} hint={hint} id={fid} optional={optional}>
      <textarea
        ref={ref}
        id={fid}
        rows={3}
        aria-invalid={!!error || undefined}
        aria-describedby={describedBy(fid, error, hint)}
        className={clsx(controlClass(error), 'h-auto py-3', className)}
        {...rest}
      />
    </FieldShell>
  )
})
