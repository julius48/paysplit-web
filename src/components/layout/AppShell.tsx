import * as Dialog from '@radix-ui/react-dialog'
import clsx from 'clsx'
import { Bell, ChevronDown, LogOut, Menu, Settings, ShieldCheck, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useMe, useNotifications } from '../../api/hooks'
import { useAuth } from '../../features/auth/AuthProvider'
import { Logo } from './Logo'
import { RouteFocus } from './RouteFocus'

const NAV = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/transactions', label: 'Transactions' },
  { to: '/destinations', label: 'Destination' },
  { to: '/split-rules', label: 'Split Rules' },
]

export function AppShell() {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  useEffect(() => setMobileOpen(false), [location.pathname])

  return (
    <div className="min-h-dvh bg-canvas">
      <RouteFocus />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow">
        Skip to main content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-9">
          <Link to="/" aria-label="PaySplit dashboard">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden h-full md:block">
            <ul className="flex h-full items-stretch gap-1">
              {NAV.map((n) => (
                <li key={n.to} className="flex">
                  <NavLink
                    to={n.to}
                    end={n.end}
                    className={({ isActive }) =>
                      clsx('flex items-center border-b-[3px] px-3 text-sm transition-colors', isActive ? 'border-brand-accent font-semibold text-ink' : 'border-transparent text-ink-2 hover:text-ink')
                    }
                  >
                    {n.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <UserMenu />
            <button className="grid size-10 place-items-center rounded-xl border border-line md:hidden" aria-label="Open menu" onClick={() => setMobileOpen(true)}>
              <Menu className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40" />
          <Dialog.Content className="fixed inset-y-0 right-0 z-50 w-72 bg-white p-5 shadow-xl" aria-describedby={undefined}>
            <div className="mb-6 flex items-center justify-between">
              <Dialog.Title className="text-lg font-semibold">Menu</Dialog.Title>
              <Dialog.Close className="rounded-lg p-2 hover:bg-canvas" aria-label="Close menu">
                <X className="size-5" aria-hidden />
              </Dialog.Close>
            </div>
            <nav aria-label="Main">
              <ul className="flex flex-col gap-1">
                {[...NAV, { to: '/notifications', label: 'Notifications' }, { to: '/settings', label: 'Settings' }].map((n) => (
                  <li key={n.to}>
                    <NavLink to={n.to} end={'end' in n} className={({ isActive }) => clsx('block rounded-xl px-4 py-3', isActive ? 'bg-brand-soft font-semibold text-brand' : 'text-ink hover:bg-canvas')}>
                      {n.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <main id="main" tabIndex={-1} className="mx-auto max-w-[1440px] px-4 pb-16 focus:outline-none sm:px-9">
        <Outlet />
      </main>
    </div>
  )
}

function NotificationBell() {
  const { data } = useNotifications()
  const unread = (data ?? []).filter((n) => !(n.read ?? n.isRead ?? n.readAt)).length
  return (
    <Link to="/notifications" className="relative grid size-10 place-items-center rounded-xl border border-line hover:bg-canvas" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
      <Bell className="size-5" aria-hidden />
      {unread > 0 && <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-semibold text-white" aria-hidden>{unread > 9 ? '9+' : unread}</span>}
    </Link>
  )
}

function UserMenu() {
  const { data: me } = useMe()
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    ref.current?.querySelector<HTMLElement>('[data-menu-item]')?.focus()
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const initials = `${me?.firstName?.[0] ?? ''}${me?.lastName?.[0] ?? ''}`.toUpperCase() || '·'
  const avatar = me?.profileImageUrl ?? me?.avatarUrl

  return (
    <div ref={ref} className="relative" onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget as Node | null)) setOpen(false) }}>
      <button ref={trigger} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="user-menu" aria-label={`Account menu${me?.firstName ? `, ${me.firstName}` : ''}`} className="flex h-10 items-center gap-2 rounded-xl border border-line px-2 hover:bg-canvas sm:px-3">
        {avatar ? <img src={avatar} alt="" className="size-6 rounded-full object-cover" /> : <span className="grid size-6 place-items-center rounded-full bg-brand-soft text-[11px] font-semibold text-brand" aria-hidden>{initials}</span>}
        <span className="hidden text-sm sm:inline">{me?.firstName ?? 'Account'}</span>
        <ChevronDown className="size-4 text-muted" aria-hidden />
      </button>
      {open && (
        <div id="user-menu" className="absolute right-0 z-40 mt-2 w-56 rounded-2xl border border-line bg-white p-1.5 shadow-lg">
          <div className="px-3 py-2 text-xs text-muted">{me?.email}</div>
          <MenuItem icon={<Settings className="size-4" />} onClick={() => { setOpen(false); navigate('/settings') }}>Settings</MenuItem>
          <MenuItem icon={<ShieldCheck className="size-4" />} onClick={() => { setOpen(false); navigate('/kyc') }}>Verification</MenuItem>
          <MenuItem icon={<LogOut className="size-4" />} onClick={async () => { setOpen(false); await signOut(); navigate('/login') }}>Sign out</MenuItem>
        </div>
      )}
    </div>
  )
}

function MenuItem({ icon, children, onClick }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void }) {
  return (
    <button data-menu-item onClick={onClick} className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-ink hover:bg-canvas">
      <span aria-hidden className="text-muted">{icon}</span>
      {children}
    </button>
  )
}
