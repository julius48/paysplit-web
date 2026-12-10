import { lazy, Suspense } from 'react'
import { createBrowserRouter, Link, RouterProvider } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { Spinner } from './components/ui/States'
import { RedirectIfAuthed, RequireAuth } from './features/auth/guards'
import { LoginPage } from './features/auth/LoginPage'
import { SignupPage } from './features/auth/SignupPage'
import { VerifyEmailPage } from './features/auth/VerifyEmailPage'
import { SetPasswordPage } from './features/auth/SetPasswordPage'
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage'
import { DashboardPage } from './features/dashboard/DashboardPage'

// Route-level code splitting: the dashboard loads first, everything else on demand.
const KycPage = lazy(() => import('./features/kyc/KycPage').then((m) => ({ default: m.KycPage })))
const TransactionsPage = lazy(() => import('./features/transactions/TransactionsPage').then((m) => ({ default: m.TransactionsPage })))
const TransactionDetailPage = lazy(() => import('./features/transactions/TransactionDetailPage').then((m) => ({ default: m.TransactionDetailPage })))
const SplitRulesPage = lazy(() => import('./features/rules/SplitRulesPage').then((m) => ({ default: m.SplitRulesPage })))
const DestinationsPage = lazy(() => import('./features/destinations/DestinationsPage').then((m) => ({ default: m.DestinationsPage })))
const WalletDetailPage = lazy(() => import('./features/destinations/WalletDetailPage').then((m) => ({ default: m.WalletDetailPage })))
const BeneficiaryDetailPage = lazy(() => import('./features/destinations/BeneficiaryDetailPage').then((m) => ({ default: m.BeneficiaryDetailPage })))
const NotificationsPage = lazy(() => import('./features/notifications/NotificationsPage').then((m) => ({ default: m.NotificationsPage })))
const SettingsPage = lazy(() => import('./features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })))

const page = (el: React.ReactNode) => <Suspense fallback={<Spinner />}>{el}</Suspense>

const router = createBrowserRouter([
  {
    element: <RedirectIfAuthed />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignupPage /> },
      { path: '/signup/verify', element: <VerifyEmailPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
    ],
  },
  // Reached with a setup token, before a session exists.
  { path: '/signup/password', element: <SetPasswordPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/kyc', element: page(<KycPage />) },
          { path: '/transactions', element: page(<TransactionsPage />) },
          { path: '/transactions/:id', element: page(<TransactionDetailPage />) },
          { path: '/split-rules', element: page(<SplitRulesPage />) },
          { path: '/destinations', element: page(<DestinationsPage />) },
          { path: '/destinations/wallets/:id', element: page(<WalletDetailPage />) },
          { path: '/destinations/beneficiaries/:id', element: page(<BeneficiaryDetailPage />) },
          { path: '/notifications', element: page(<NotificationsPage />) },
          { path: '/settings', element: page(<SettingsPage />) },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
])

function NotFound() {
  return (
    <div className="py-24 text-center">
      <h1 className="text-2xl font-medium">Page not found</h1>
      <Link to="/" className="mt-4 inline-block text-brand hover:underline">Back to dashboard</Link>
    </div>
  )
}

export default function App() {
  return <RouterProvider router={router} />
}
