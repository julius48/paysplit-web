import clsx from 'clsx'
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'

interface FieldShellProps {
  label: string
  error?: string
  hint?: ReactNode
  id: string
  children: ReactNode
  optional?: boolean
  hideLabel?: boolean
}

/** Label + control + hint/error, wired with aria-describedby so screen readers announce both. */
function FieldShell({ label, error, hint, id, children, optional, hideLabel }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={clsx('text-sm leading-5 font-medium text-label', hideLabel && 'sr-only')}>
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium text-danger-badge">
          {error}
        </p>
      )}
    </div>
  )
}

const controlClass = (error?: string) =>
  clsx(
    'h-[60px] w-full rounded-xl border bg-white px-3.5 text-base leading-6 text-ink shadow-[var(--shadow-xs)] placeholder:text-placeholder transition-colors',
    'focus:border-brand focus:outline-none focus-visible:outline-2 focus-visible:outline-brand/40 focus-visible:outline-offset-0',
    'disabled:bg-white disabled:text-placeholder disabled:cursor-not-allowed',
    error ? 'border-danger-badge' : 'border-field',
  )

const describedBy = (id: string, error?: string, hint?: ReactNode) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label: string
  error?: string
  hint?: ReactNode
  optional?: boolean
  prefix?: ReactNode
  hideLabel?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, error, hint, optional, id, className, prefix, hideLabel, ...rest }, ref) {
  const autoId = useId()
  const fid = id ?? autoId
  return (
    <FieldShell label={label} error={error} hint={hint} id={fid} optional={optional} hideLabel={hideLabel}>
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-placeholder">{prefix}</span>}
        <input
          ref={ref}
          id={fid}
          aria-invalid={!!error || undefined}
          aria-describedby={describedBy(fid, error, hint)}
          className={clsx(controlClass(error), prefix && 'pl-8', className)}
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
  /** Decoration drawn inside the control on the left (e.g. a colour dot). */
  leading?: ReactNode
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ label, error, hint, optional, id, className, placeholder, leading, children, ...rest }, ref) {
  const autoId = useId()
  const fid = id ?? autoId
  return (
    <FieldShell label={label} error={error} hint={hint} id={fid} optional={optional}>
      <div className="relative">
      {leading && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center">{leading}</span>}
      <select
        ref={ref}
        id={fid}
        aria-invalid={!!error || undefined}
        aria-describedby={describedBy(fid, error, hint)}
        className={clsx(controlClass(error), 'appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%2724%27%20height%3D%2724%27%20fill%3D%27none%27%20stroke%3D%27%23464646%27%20stroke-width%3D%271.5%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M19.92%208.95l-6.52%206.52c-.77.77-2.03.77-2.8%200L4.08%208.95%27/%3E%3C/svg%3E")] bg-[length:24px] bg-[right_14px_center] bg-no-repeat pr-12', leading && 'pl-12', className)}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {children}
      </select>
      </div>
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
        className={clsx(controlClass(error), 'h-auto min-h-[60px] py-3.5', className)}
        {...rest}
      />
    </FieldShell>
  )
})

export interface PrefixFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label: string
  error?: string
  hint?: ReactNode
  /** The left segment: a short select such as "+234" or "NGN". */
  prefixLabel: string
  prefixValue: string
  prefixOptions: { value: string; label: string }[]
  onPrefixChange?: (v: string) => void
}

/** Figma phone / currency input: a select segment fused to the text input, one border, divider between. */
export const PrefixField = forwardRef<HTMLInputElement, PrefixFieldProps>(function PrefixField({ label, error, hint, id, prefixLabel, prefixValue, prefixOptions, onPrefixChange, className, ...rest }, ref) {
  const autoId = useId()
  const fid = id ?? autoId
  return (
    <FieldShell label={label} error={error} hint={hint} id={fid}>
      <div className={clsx('flex h-[60px] overflow-hidden rounded-xl border bg-white shadow-[var(--shadow-xs)] focus-within:border-brand', error ? 'border-danger-badge' : 'border-field', className)}>
        <select
          aria-label={prefixLabel}
          value={prefixValue}
          onChange={(e) => onPrefixChange?.(e.target.value)}
          disabled={prefixOptions.length < 2}
          className='shrink-0 appearance-none border-r border-field bg-white bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%2724%27%20height%3D%2724%27%20fill%3D%27none%27%20stroke%3D%27%23464646%27%20stroke-width%3D%271.5%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M19.92%208.95l-6.52%206.52c-.77.77-2.03.77-2.8%200L4.08%208.95%27/%3E%3C/svg%3E")] bg-[length:18px] bg-[right_12px_center] bg-no-repeat py-0 pr-10 pl-3.5 text-base text-ink focus:outline-none disabled:opacity-100'
        >
          {prefixOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <input
          ref={ref}
          id={fid}
          aria-invalid={!!error || undefined}
          aria-describedby={describedBy(fid, error, hint)}
          className="min-w-0 flex-1 bg-transparent px-3.5 text-base text-ink placeholder:text-placeholder focus:outline-none disabled:text-placeholder"
          {...rest}
        />
      </div>
    </FieldShell>
  )
})
