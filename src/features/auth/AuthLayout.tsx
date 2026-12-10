import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import logoBlack from '../../assets/icons/forbidden-black.svg'
import xClose from '../../assets/icons/x-close.svg'
import { setDocumentTitle } from '../../components/layout/RouteFocus'
import { Landing } from './Landing'

/**
 * Figma auth dialogs (6016:25416 and siblings): a 540px white modal with the black mark,
 * centred title and a divided action row, over the landing page.
 */
export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => setDocumentTitle(title), [title])
  return (
    <div className="relative min-h-dvh">
      {/* The landing page sits behind the dialog; it is decoration here, so keep it out of tab order and the a11y tree. */}
      <div aria-hidden inert className="fixed inset-0 overflow-hidden">
        <Landing backdrop />
      </div>
      <div className="fixed inset-0 bg-[#0c111d]/70 backdrop-blur-[8px]" aria-hidden />
      <div className="relative flex min-h-dvh items-center justify-center px-4 py-8">
        <main id="main" tabIndex={-1} className="relative w-full max-w-[540px] overflow-hidden rounded-[20px] bg-white shadow-[var(--shadow-modal)] focus:outline-none">
          <Link to="/welcome" aria-label="Close" className="absolute top-4 right-4 grid place-items-center rounded-lg p-2.5 hover:bg-panel">
            <img src={xClose} alt="" aria-hidden width={24} height={24} />
          </Link>
          <div className="flex flex-col items-center gap-4 px-6 pt-6 pb-5 text-center">
            <img src={logoBlack} alt="" aria-hidden width={48} height={48} />
            <div className="flex w-full flex-col gap-1">
              <h1 className="text-2xl leading-7 font-medium text-black">{title}</h1>
              {subtitle && <p className="text-sm leading-5 text-[#475467]">{subtitle}</p>}
            </div>
          </div>
          <div className="px-6 pb-6">
            {children}
            {footer && <p className="mt-3 text-center text-base leading-[1.5] text-[#6c6c6c]">{footer}</p>}
          </div>
        </main>
      </div>
    </div>
  )
}

/** Figma "_Modal actions": a full-width divider 32px below the fields, then the buttons. Place last in the form. */
export function AuthActions({ children }: { children: ReactNode }) {
  return <div className="-mx-6 mt-8 flex flex-col gap-3 border-t border-[#e4e7ec] px-6 pt-6">{children}</div>
}

/** "Don’t have an account? Create One": Figma's semibold, underlined brand link. */
export function AuthLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="font-semibold text-brand underline">{children}</Link>
}
