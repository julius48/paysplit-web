import clsx from 'clsx'

/** Vuesax icons exported from the Figma file (src/assets/icons). Decorative: always aria-hidden. */
const urls = import.meta.glob('../../assets/icons/*.{svg,png}', { eager: true, import: 'default', query: '?url' }) as Record<string, string>
const ICONS = Object.fromEntries(Object.entries(urls).map(([path, url]) => [path.split('/').pop()!.replace(/\.(svg|png)$/, ''), url]))

export type IconName = string

export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  const src = ICONS[name]
  if (!src && import.meta.env.DEV) console.warn(`Missing icon: ${name}`)
  return <img src={src} alt="" aria-hidden width={size} height={size} className={clsx('shrink-0', className)} style={{ width: size, height: size }} />
}
