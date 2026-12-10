import clsx from 'clsx'

/** Round avatar: the user's photo when there is one, otherwise initials on #E4E4E4. */
export function Avatar({ src, name, size = 23, className }: { src?: string | null; name?: string; size?: number; className?: string }) {
  const initials = (name ?? '').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '·'
  return src ? (
    <img src={src} alt="" className={clsx('shrink-0 rounded-full bg-line object-cover', className)} style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden className={clsx('grid shrink-0 place-items-center rounded-full bg-line font-medium text-ink-2', className)} style={{ width: size, height: size, fontSize: Math.max(10, size * 0.4) }}>
      {initials}
    </span>
  )
}
