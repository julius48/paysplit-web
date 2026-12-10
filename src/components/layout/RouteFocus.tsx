import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

const TITLES: Array<[RegExp, string]> = [
  [/^\/$/, 'Dashboard'],
  [/^\/kyc/, 'Verify your identity'],
  [/^\/transactions\/.+/, 'Transaction details'],
  [/^\/transactions/, 'Transactions'],
  [/^\/split-rules/, 'Split rules'],
  [/^\/destinations\/wallets\//, 'Wallet'],
  [/^\/destinations\/beneficiaries\//, 'Beneficiary'],
  [/^\/destinations/, 'Wallets & beneficiaries'],
  [/^\/notifications/, 'Notifications'],
  [/^\/settings/, 'Settings'],
]

export const setDocumentTitle = (page: string) => { document.title = `${page} · PaySplit` }

/**
 * After client-side navigation: update the document title (WCAG 2.4.2) and move
 * focus to <main>, so screen-reader and keyboard users start at the new page's
 * content instead of wherever the old link was.
 */
export function RouteFocus() {
  const { pathname } = useLocation()
  const first = useRef(true)
  useEffect(() => {
    setDocumentTitle(TITLES.find(([re]) => re.test(pathname))?.[1] ?? 'Page not found')
    if (first.current) { first.current = false; return }
    document.getElementById('main')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}
