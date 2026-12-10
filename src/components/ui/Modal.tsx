import * as Dialog from '@radix-ui/react-dialog'
import clsx from 'clsx'
import type { ReactNode } from 'react'
import logoBlack from '../../assets/icons/forbidden-black.svg'
import xClose from '../../assets/icons/x-close.svg'
import wave from '../../assets/modal-wave.jpg'

/**
 * Accessible modal (focus trap, Esc to close, labelled by title) on Radix Dialog,
 * styled as the Figma "Modal": white, 20px radius, xl shadow, centred header,
 * a #E4E7EC divider above the actions.
 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  align = 'center',
  logo,
  decorated,
  hero,
  hideClose,
  bleed,
  footerEnd,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  /** sm 400 · md 540 · lg 678 · xl 803 (Figma widths) */
  size?: 'sm' | 'md' | 'lg' | 'xl'
  align?: 'center' | 'left'
  /** PaySplit mark above the title (auth dialogs). */
  logo?: boolean
  /** Grey wave artwork behind the header (create dialogs). */
  decorated?: boolean
  /** Artwork above the title (success dialogs). */
  hero?: ReactNode
  hideClose?: boolean
  /** Body spans the full width (no side padding). */
  bleed?: boolean
  /** Actions sit at the right at their natural width. */
  footerEnd?: boolean
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay fixed inset-0 z-40 bg-[#0c111d]/70 backdrop-blur-[8px]" />
        <Dialog.Content
          className={clsx(
            'fixed top-1/2 left-1/2 z-50 flex max-h-[94dvh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[20px] bg-white shadow-[var(--shadow-modal)] focus:outline-none',
            { sm: 'max-w-[400px]', md: 'max-w-[540px]', lg: 'max-w-[678px]', xl: 'max-w-[803px]' }[size],
          )}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <div className="overflow-y-auto">
            {hero}
            <div className={clsx('relative flex flex-col gap-4 px-6 pb-5', decorated ? 'pt-12' : 'pt-6', align === 'center' ? 'items-center text-center' : 'items-start pr-16 text-left')}>
              {decorated && (
                <div aria-hidden className="pointer-events-none absolute inset-0 -z-0 bg-white">
                  <img src={wave} alt="" className="absolute size-full object-cover mix-blend-luminosity" />
                  <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(-1.8deg, #fff 37.5%, rgba(255,255,255,.89) 50.2%, rgba(255,255,255,.7) 61.8%, rgba(255,255,255,0) 92.5%)' }} />
                </div>
              )}
              {logo && <img src={logoBlack} alt="" aria-hidden width={48} height={48} className="relative" />}
              <div className="relative flex w-full flex-col gap-1">
                <Dialog.Title className={clsx(decorated ? "font-['DM_Sans'] font-semibold text-[#101828]" : 'font-medium text-black', align === 'center' ? 'text-2xl leading-7' : 'text-xl leading-7')}>{title}</Dialog.Title>
                {description && <Dialog.Description className={clsx('text-sm leading-5 text-muted', decorated && "font-['DM_Sans']")}>{description}</Dialog.Description>}
              </div>
            </div>
            {children !== undefined && <div className={bleed ? undefined : 'px-6 pb-2'}>{children}</div>}
          </div>
          {!hideClose && (
            <Dialog.Close className="absolute top-4 right-4 grid place-items-center rounded-lg p-2.5 hover:bg-panel" aria-label="Close">
              <img src={xClose} alt="" aria-hidden width={24} height={24} />
            </Dialog.Close>
          )}
          {footer && (
            <div className={clsx('border-t border-[#e4e7ec]', children !== undefined && !bleed && 'mt-6')}>
              <div className={clsx('flex gap-3 px-6 pt-6 pb-6', footerEnd ? 'justify-end' : 'flex-col-reverse sm:flex-row [&>*]:flex-1')}>{footer}</div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
