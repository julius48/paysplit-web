import clsx from 'clsx'
import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react'

/**
 * Figma "Segmented code field": six 60px boxes (radius 10, #DDE3E8, active #33A7F5, DM Sans 24).
 * One real input sits over the boxes, so paste, autofill of one-time codes and screen readers
 * all see a single field; the boxes only mirror its value.
 */
export const OtpInput = forwardRef<HTMLInputElement, { label: string; value: string; length?: number; error?: string } & InputHTMLAttributes<HTMLInputElement>>(
  function OtpInput({ label, value, length = 6, error, onFocus, onBlur, ...rest }, ref) {
    const id = useId()
    const [focused, setFocused] = useState(false)
    const active = Math.min(value.length, length - 1)
    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="sr-only">{label}</label>
        <div className="relative flex gap-2.5 sm:px-[42px]">
          {Array.from({ length }, (_, i) => (
            <span
              key={i}
              aria-hidden
              className={clsx(
                "grid h-[60px] min-w-0 flex-1 place-items-center rounded-[10px] border bg-white font-['DM_Sans'] text-2xl leading-6 font-medium text-[#102d40]",
                error ? 'border-danger-badge' : focused && i === active ? 'border-brand' : 'border-[#dde3e8]',
              )}
            >
              {value[i] ?? ''}
            </span>
          ))}
          <input
            ref={ref}
            id={id}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={length}
            aria-invalid={!!error || undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            className="absolute inset-0 size-full cursor-text appearance-none border-0 bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
            onFocus={(e) => { setFocused(true); onFocus?.(e) }}
            onBlur={(e) => { setFocused(false); onBlur?.(e) }}
            {...rest}
          />
        </div>
        {error && <p id={`${id}-error`} role="alert" className="text-center text-sm font-medium text-danger-badge">{error}</p>}
      </div>
    )
  },
)
