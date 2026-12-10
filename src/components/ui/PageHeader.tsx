import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import arrowBack from '../../assets/icons/arrow-back.svg'

/** Figma page "Overview": Arimo 24 title, breadcrumbs (blue / #BEC2CC slash / #727A90), actions on the right. */
export function PageHeader({ title, crumbs = [], actions }: { title: string; crumbs?: { label: string; to?: string }[]; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-9">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-2xl leading-8 tracking-[0.12px] text-black">{title}</h1>
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-sm leading-5 tracking-[0.07px]">
              {crumbs.map((c, i) => (
                <li key={c.label} className="flex items-center gap-2">
                  {i > 0 && <span aria-hidden className="font-medium text-[#bec2cc]">/</span>}
                  {c.to ? (
                    <Link to={c.to} className="font-medium text-brand hover:underline">{c.label}</Link>
                  ) : (
                    <span aria-current="page" className="text-crumb">{c.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  )
}

/** The rounded white container under the page header (Figma "Dashboard panels"). */
export function PageBody({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-2.5 rounded-[32px] border border-line bg-white p-2 pb-3 sm:mx-5 sm:p-4 sm:pb-5 ${className}`}>{children}</div>
}

/** "← Name" row at the top of a detail page body, with optional actions on the right. */
export function DetailTitle({ title, back, backLabel, actions }: { title: string; back: string; backLabel: string; actions?: ReactNode }) {
  return (
    <div className="flex min-h-[41px] flex-wrap items-center justify-between gap-3 px-2 sm:px-4">
      <div className="flex items-center gap-4">
        <Link to={back} aria-label={`Back to ${backLabel}`} className="grid place-items-center rounded-lg p-0.5 hover:bg-panel">
          <img src={arrowBack} alt="" aria-hidden width={20} height={20} />
        </Link>
        <h2 className="font-['DM_Sans'] text-xl leading-[1.2] font-medium text-black">{title}</h2>
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  )
}
