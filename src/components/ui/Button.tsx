import clsx from 'clsx'
import { Loader2 } from 'lucide-react'
import { forwardRef, type ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'dark'
type Size = 'xs' | 'sm' | 'md' | 'lg'

// Figma: primary #33A7F5 / 12px radius / 60px tall; secondary is white with a #D0D5DD border.
const variants: Record<Variant, string> = {
  primary: 'bg-brand text-white font-medium shadow-[var(--shadow-xs)] hover:bg-brand-hover disabled:opacity-50',
  secondary: 'bg-white text-label border border-field shadow-[var(--shadow-xs)] hover:bg-panel disabled:opacity-60',
  outline: 'bg-white text-brand border border-brand hover:bg-brand-soft disabled:opacity-60',
  ghost: 'text-ink hover:bg-panel',
  danger: 'bg-danger-badge text-white font-medium hover:opacity-90 disabled:opacity-50',
  dark: 'bg-[#00000033] text-white border border-white/40 shadow-[0px_0px_1px_0px_#00000040] hover:bg-white/10',
}
const sizes: Record<Size, string> = {
  xs: 'h-8 px-3 text-sm rounded-lg',
  sm: 'h-10 px-4 text-sm rounded-xl',
  md: 'h-[60px] px-5 text-sm rounded-xl',
  lg: 'h-[60px] px-[18px] text-base rounded-xl',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  block?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'lg', loading, block, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap transition-colors disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
})
