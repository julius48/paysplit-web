import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '../../components/layout/Logo'
import { setDocumentTitle } from '../../components/layout/RouteFocus'

/** Dark hero backdrop with the form in a white panel, as in the Figma auth modals. */
export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => setDocumentTitle(title), [title])
  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_bottom_left,#0e3a5c_0%,#05080c_55%,#000_100%)] px-4 py-8 sm:py-14">
      <header className="mx-auto mb-8 flex max-w-[1200px] items-center justify-between">
        <Link to="/" aria-label="PaySplit home" className="text-white">
          <Logo invert />
        </Link>
      </header>
      <main id="main" className="mx-auto w-full max-w-[480px] rounded-3xl bg-white p-6 shadow-2xl sm:p-9">
        <h1 className="text-2xl font-semibold text-ink">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
      </main>
    </div>
  )
}
