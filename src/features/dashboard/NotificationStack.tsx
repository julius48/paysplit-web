import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useNotifications } from '../../api/hooks'
import { Icon } from '../../components/ui/Icon'

const cardBg = (glow: number, base: string) =>
  `url("data:image/svg+xml;utf8,<svg viewBox='0 0 329 323' xmlns='http://www.w3.org/2000/svg' preserveAspectRatio='none'><rect x='0' y='0' height='100%' width='100%' fill='url(%23g)' opacity='${glow}'/><defs><radialGradient id='g' gradientUnits='userSpaceOnUse' cx='0' cy='0' r='10' gradientTransform='matrix(16.8 10.3 34.577 -56.398 79.5 260.5)'><stop stop-color='rgba(51,167,245,1)' offset='0'/><stop stop-color='rgba(51,167,245,0.74902)' offset='0.45'/><stop stop-color='rgba(51,167,245,0)' offset='1'/></radialGradient></defs></svg>"), ${base}`

function Card({ text, style, className, interactive }: { text: string; style?: React.CSSProperties; className?: string; interactive?: boolean }) {
  return (
    <div className={`flex h-[323px] w-[329px] flex-col gap-12 overflow-hidden rounded-[20px] px-5 pt-5 ${className ?? ''}`} style={style} aria-hidden={!interactive}>
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-white"><Icon name="notification-white" size={14} />Notification</span>
        {interactive ? (
          <Link to="/notifications" className="flex items-center gap-1 text-brand hover:underline">View <Icon name="arrow-right-blue-sm" size={14} /></Link>
        ) : (
          <span className="flex items-center gap-1 text-brand">View <Icon name="arrow-right-blue-sm" size={14} /></span>
        )}
      </div>
      <p className="line-clamp-4 text-lg leading-[27px] text-white">{text}</p>
    </div>
  )
}

/** Figma "Component 16": the latest notification on top of two tilted, faded cards, with carousel dots. */
export function NotificationStack() {
  const { data } = useNotifications()
  const items = (data ?? []).slice(0, 3)
  const [i, setI] = useState(0)
  if (!items.length) return null
  const text = (n: (typeof items)[number]) => String(n.title ?? n.message ?? n.body ?? '')
  const cur = items[Math.min(i, items.length - 1)]
  return (
    <div className="absolute top-[98px] left-[calc(50%+72.5px)] hidden h-[415px] w-[469px] -translate-x-1/2 lg:block" aria-live="polite">
      <Card text="" className="absolute top-[140px] left-[84px] rotate-[4.21deg] opacity-15 shadow-[0_0_1px_#00000040]" style={{ backgroundImage: cardBg(0.23, 'linear-gradient(90deg, rgba(0,0,0,.24), rgba(0,0,0,.24))') }} />
      <Card text="" className="absolute top-[56px] left-[44px] rotate-[3.1deg] opacity-35 shadow-[0_0_1px_#00000040]" style={{ backgroundImage: cardBg(0.55, 'linear-gradient(90deg, #000, #000)') }} />
      <Card interactive text={text(cur)} className="absolute top-0 left-0" style={{ backgroundImage: cardBg(0.23, 'linear-gradient(90deg, #000, #000)') }} />
      {items.length > 1 ? <Dots count={items.length} index={i} onSelect={setI} /> : <Dots decorative />}
    </div>
  )
}

export function Dots({ count = 3, index = 0, onSelect, decorative }: { count?: number; index?: number; onSelect?: (i: number) => void; decorative?: boolean }) {
  if (decorative)
    return (
      <div className="absolute top-[219px] left-[137px] flex w-[50px] gap-0.5" aria-hidden>
        <span className="h-1 flex-1 rounded-[40px] bg-brand" /><span className="h-1 w-2 rounded-[40px] bg-[#17415d]" /><span className="h-1 w-2 rounded-[40px] bg-[#17415d]" />
      </div>
    )
  return (
    <div className="absolute top-[219px] left-[137px] flex w-[50px] gap-0.5" role="tablist" aria-label="Notifications">
      {Array.from({ length: count }, (_, k) => (
        <button key={k} role="tab" aria-selected={k === index} aria-label={`Notification ${k + 1}`} onClick={() => onSelect?.(k)} className={k === index ? 'h-1 flex-1 rounded-[40px] bg-brand' : 'h-1 w-2 rounded-[40px] bg-[#17415d]'} />
      ))}
    </div>
  )
}
