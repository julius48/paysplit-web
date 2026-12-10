import * as Dialog from '@radix-ui/react-dialog'
import clsx from 'clsx'
import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useMe, useNotifications } from '../../api/hooks'
import { Icon } from '../ui/Icon'
import { AccountModal } from './AccountModal'
import { Avatar } from './Avatar'
import { Logo } from './Logo'
import { RouteFocus } from './RouteFocus'

const NAV = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/transactions', label: 'Transactions' },
  { to: '/destinations', label: 'Destination' },
  { to: '/split-rules', label: 'Split Rules' },
]

const iconBtn = 'relative grid size-10 place-items-center rounded-xl border border-line bg-white hover:bg-panel'

/** Figma "Navigation": 63px white bar, brand left, tabs centred (active: 4px #33A7F5 underline), utilities right. */
export function AppShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const { data: me } = useMe()
  useEffect(() => setMobileOpen(false), [location.pathname])

  return (
    <div className="min-h-dvh bg-canvas">
      <RouteFocus />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow">
        Skip to main content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="flex h-[63px] items-center justify-between gap-4 px-4 sm:px-9">
          <Link to="/" aria-label="PaySplit dashboard" className="lg:w-[216px]">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden h-full md:block">
            <ul className="flex h-full items-stretch">
              {NAV.map((n) => (
                <li key={n.to} className="flex">
                  <NavLink
                    to={n.to}
                    end={n.end}
                    className={({ isActive }) => clsx('flex items-center border-b-4 px-3 pt-1 text-sm text-ink', isActive ? 'border-brand font-semibold' : 'border-transparent hover:border-line')}
                  >
                    {n.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center justify-end gap-3 lg:w-[216px]">
            <button className={clsx(iconBtn, 'hidden sm:grid')} aria-label="Search transactions" onClick={() => navigate('/transactions?focus=search')}>
              <Icon name="search" size={20} />
            </button>
            <NotificationBell />
            <button onClick={() => setAccountOpen(true)} className="flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 hover:bg-panel" aria-label={`Account${me?.firstName ? `, ${me.firstName}` : ''}`} aria-haspopup="dialog">
              <Avatar src={me?.profileImageUrl ?? me?.avatarUrl} name={[me?.firstName, me?.lastName].join(' ')} />
              <span className="hidden text-sm text-ink sm:inline">{me?.firstName ?? 'Account'}</span>
            </button>
            <button className={clsx(iconBtn, 'md:hidden')} aria-label="Open menu" onClick={() => setMobileOpen(true)}>
              <Menu className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      </header>
      <AccountModal open={accountOpen} onOpenChange={setAccountOpen} />

      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-[#0c111d]/60" />
          <Dialog.Content className="fixed inset-y-0 right-0 z-50 w-72 bg-white p-5 shadow-xl" aria-describedby={undefined}>
            <div className="mb-6 flex items-center justify-between">
              <Dialog.Title className="text-lg font-medium">Menu</Dialog.Title>
              <Dialog.Close className="rounded-lg p-2 hover:bg-panel" aria-label="Close menu">
                <X className="size-5" aria-hidden />
              </Dialog.Close>
            </div>
            <nav aria-label="Main">
              <ul className="flex flex-col gap-1">
                {[...NAV, { to: '/notifications', label: 'Notifications' }, { to: '/settings', label: 'Profile & Setting' }].map((n) => (
                  <li key={n.to}>
                    <NavLink to={n.to} end={'end' in n} className={({ isActive }) => clsx('block rounded-xl px-4 py-3 text-sm', isActive ? 'bg-brand-soft font-semibold text-ink' : 'text-ink hover:bg-panel')}>
                      {n.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <main id="main" tabIndex={-1} className="pb-10 focus:outline-none">
        <Outlet />
      </main>
    </div>
  )
}

function NotificationBell() {
  const { data } = useNotifications()
  const unread = (data ?? []).filter((n) => !(n.read ?? n.isRead ?? n.readAt)).length
  return (
    <Link to="/notifications" className={iconBtn} aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
      <Icon name="notification" size={20} />
      {unread > 0 && <span className="absolute top-2 right-2.5 size-2 rounded-full bg-danger ring-2 ring-white" aria-hidden />}
    </Link>
  )
}
