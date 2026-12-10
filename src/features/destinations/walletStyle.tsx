import type { AccentColor } from '../../api/types'
import knob from '../../assets/icons/progress-knob.svg'
import { Icon } from '../../components/ui/Icon'

/** Wallet accents from the Figma cards: solid icon tile + soft gradient start. */
export const ACCENTS: Record<AccentColor, { solid: string; soft: string; label: string }> = {
  green: { solid: '#0f9523', soft: '#eaffed', label: 'Green' },
  orange: { solid: '#fc4f24', soft: '#ffede8', label: 'Orange' },
  purple: { solid: '#8a38f5', soft: '#f0e5ff', label: 'Purple' },
  blue: { solid: '#33a7f5', soft: '#eaf6ff', label: 'Blue' },
  red: { solid: '#e03131', soft: '#ffeaea', label: 'Red' },
  yellow: { solid: '#e8a400', soft: '#fff6dd', label: 'Yellow' },
  teal: { solid: '#0f9a9c', soft: '#e3f8f8', label: 'Teal' },
  pink: { solid: '#d6336c', soft: '#ffe8f0', label: 'Pink' },
}
export const accentOf = (c?: AccentColor | string | null) => ACCENTS[(c as AccentColor) ?? 'blue'] ?? ACCENTS.blue

/** Figma uses airplane (travel), health (emergency) and wallet (everything else). */
export function walletIconName(category?: string | null) {
  const c = (category ?? '').toLowerCase()
  if (/vacation|trip|travel/.test(c)) return 'airplane'
  if (/emergency|health|medical/.test(c)) return 'health'
  return 'wallet'
}

/** Solid accent tile with the white vuesax icon (39px on cards, 53px on the large cards). */
export function WalletIcon({ color, category, size = 39 }: { color?: AccentColor | string | null; category?: string | null; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center" style={{ width: size, height: size, borderRadius: size * 0.15, background: accentOf(color).solid }} aria-hidden>
      <Icon name={walletIconName(category)} size={Math.round(size * 0.7)} />
    </span>
  )
}

/** Figma wallet target bar: grey track, black bar with #272727 diagonal stripes, glass knob at the end. */
export function WalletProgress({ pct, label }: { pct: number; label: string }) {
  const p = Math.max(0, Math.min(100, pct))
  return (
    <div className="relative h-[41px] w-full" role="progressbar" aria-label={label} aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100}>
      <div className="absolute inset-x-0 top-[8px] h-[26px] overflow-hidden rounded-lg bg-[#ecececab]">
        <div className="h-full rounded-l-lg bg-[#121212]" style={{ width: `${p}%`, backgroundImage: 'repeating-linear-gradient(45deg, #272727 0 3px, transparent 3px 8.15px)' }} />
      </div>
      <span aria-hidden className="absolute -top-px size-[43px] -translate-x-1/2" style={{ left: `clamp(21px, ${p}%, calc(100% - 21px))` }}>
        <span className="absolute inset-[1.5px] rounded-full backdrop-blur-[6px]" />
        <img src={knob} alt="" width={43} height={43} className="relative" />
      </span>
    </div>
  )
}
