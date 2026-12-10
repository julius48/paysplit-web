import clsx from 'clsx'
import { Icon } from './Icon'

const urls = import.meta.glob('../../assets/icons/*.svg', { eager: true, import: 'default', query: '?url' }) as Record<string, string>
const byName = Object.fromEntries(Object.entries(urls).map(([p, u]) => [p.split('/').pop()!.replace('.svg', ''), u]))

/** A Figma icon recoloured with currentColor (CSS mask), for icons the design shows in several colours. */
export function MaskIcon({ name, size = 24, className }: { name: string; size?: number; className?: string }) {
  const url = byName[name]
  if (!url) return <Icon name={name} size={size} className={className} />
  return <span aria-hidden className={clsx('inline-block shrink-0 bg-current', className)} style={{ width: size, height: size, mask: `url("${url}") center / contain no-repeat`, WebkitMask: `url("${url}") center / contain no-repeat` }} />
}
