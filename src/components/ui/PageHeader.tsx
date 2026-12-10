import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function PageHeader({ title, crumbs = [], actions }: { title: string; crumbs?: { label: string; to?: string }[]; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 py-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-medium text-ink sm:text-[28px]">{title}</h1>
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mt-1">
            <ol className="flex flex-wrap items-center gap-2 text-sm">
              {crumbs.map((c, i) => (
                <li key={c.label} className="flex items-center gap-2">
                  {i > 0 && <span aria-hidden className="text-muted">/</span>}
                  {c.to ? (
                    <Link to={c.to} className="text-brand hover:underline">
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-muted">
                      {c.label}
                    </span>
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
