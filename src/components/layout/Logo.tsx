import clsx from 'clsx'
import mark from '../../assets/icons/forbidden.svg'

/** Figma "Brand": the bold "forbidden" mark (30px, #33A7F5) + "Paysplit" in Inter Medium 16. */
export function Logo({ invert }: { invert?: boolean }) {
  return (
    <span className="inline-flex items-center gap-[9px]">
      <img src={mark} alt="" aria-hidden width={30} height={30} />
      <span className={clsx('text-base font-medium', invert ? 'text-white' : 'text-ink')}>Paysplit</span>
    </span>
  )
}
