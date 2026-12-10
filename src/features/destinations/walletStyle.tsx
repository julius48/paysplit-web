import clsx from 'clsx'
import { PiggyBank } from 'lucide-react'
import type { AccentColor } from '../../api/types'

export const ACCENTS: Record<AccentColor, { solid: string; soft: string }> = {
  green: { solid: 'bg-[#1f9d55]', soft: 'from-[#e9f8ef]' },
  orange: { solid: 'bg-[#e8590c]', soft: 'from-[#fdf0e8]' },
  purple: { solid: 'bg-[#7c3aed]', soft: 'from-[#f3ecfe]' },
  blue: { solid: 'bg-[#0b74c4]', soft: 'from-[#e8f4fe]' },
  red: { solid: 'bg-[#c92a2a]', soft: 'from-[#fdecec]' },
  yellow: { solid: 'bg-[#b7791f]', soft: 'from-[#fdf6e3]' },
  teal: { solid: 'bg-[#0f8b8d]', soft: 'from-[#e6f6f6]' },
  pink: { solid: 'bg-[#c2255c]', soft: 'from-[#fdebf2]' },
}

export function WalletIcon({ color = 'blue', size = 'md' }: { color?: AccentColor; size?: 'md' | 'lg' }) {
  return (
    <span className={clsx('grid shrink-0 place-items-center rounded-xl text-white', ACCENTS[color]?.solid ?? ACCENTS.blue.solid, size === 'lg' ? 'size-14' : 'size-10')} aria-hidden>
      <PiggyBank className={size === 'lg' ? 'size-7' : 'size-5'} />
    </span>
  )
}
