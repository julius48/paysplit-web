import clsx from 'clsx'
import type { ReactNode } from 'react'
import { Icon } from './Icon'

/**
 * Figma "Avatar and file upload" choice card: grey icon tile, title + caption, radio on the right.
 * Selected: black border; otherwise #EAEAEA. A real radio input sits underneath for keyboard and screen readers.
 */
export function RadioCard({ name, checked, onSelect, icon, title, caption, disabled }: { name: string; checked: boolean; onSelect: () => void; icon?: ReactNode; title: string; caption?: string; disabled?: boolean }) {
  return (
    <label
      className={clsx(
        'flex min-w-0 flex-1 cursor-pointer items-start gap-5 rounded-[14px] border p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#0b74c4]',
        checked ? 'border-black' : 'border-[#eaeaea]',
        disabled && 'cursor-not-allowed opacity-60',
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} disabled={disabled} className="sr-only" />
      <span className="flex min-w-0 flex-1 items-start gap-2">
        {icon && <span className="grid size-[42px] shrink-0 place-items-center rounded-xl bg-[#f3f3f3]">{icon}</span>}
        <span className="min-w-0 flex-1 font-['DM_Sans'] text-sm">
          <span className="block truncate leading-[1.55] font-medium text-[#131316]">{title}</span>
          {caption && <span className="block truncate leading-[1.4] text-[#888]">{caption}</span>}
        </span>
      </span>
      {checked ? <Icon name="radio-on-alt" size={24} /> : <span aria-hidden className="size-6 shrink-0 rounded-xl border-[1.5px] border-[#e5e7ea]" />}
    </label>
  )
}
