/**
 * Dev-only mock API (VITE_MOCK=1), with the sample data from the Figma file.
 * Used to review every signed-in screen without a live account. Never shipped:
 * the import in lib/api.ts sits behind a build-time constant.
 * Add ?empty to the URL once to see the empty states (stored in sessionStorage).
 */
const K = 100 // kobo per naira
const empty = () => sessionStorage.getItem('mock-empty') === '1'
if (typeof location !== 'undefined' && location.search.includes('empty')) sessionStorage.setItem('mock-empty', '1')
if (typeof location !== 'undefined' && location.search.includes('full')) sessionStorage.removeItem('mock-empty')

const user = { id: 'u1', firstName: 'Paul', lastName: 'Clarke', email: 'paulclarke@gmail.com', phoneNumber: '3455674567', kycStatus: 'approved', createdAt: '2024-01-12T10:00:00Z', onboarding: { emailVerified: true, kycStatus: 'approved', setupCompleted: true } }
const cat = (id: string, name: string) => ({ id, name })
const categories = [cat('c1', 'Vacation'), cat('c2', 'Emergency'), cat('c3', 'Investment'), cat('c4', 'Savings'), cat('c5', 'Food & Drinks'), cat('c6', 'Family Support'), cat('c7', 'Rent & Housing')]
const wallets = [
  { id: 'w1', name: 'Dec Trip Fund', accentColor: 'green', category: categories[0], balance: 220000 * K, targetAmount: 1500000 * K, totalAllocated: 2610000 * K, totalMovedBack: 1000000 * K, createdAt: '2026-12-23T10:00:00Z' },
  { id: 'w2', name: 'Emergency Buffer', accentColor: 'orange', category: categories[1], balance: 220000 * K, targetAmount: 1500000 * K, totalAllocated: 400000 * K, totalMovedBack: 0, createdAt: '2026-12-23T10:00:00Z' },
  { id: 'w3', name: 'Wealth Pocket', accentColor: 'purple', category: categories[2], balance: 220000 * K, targetAmount: 1500000 * K, totalAllocated: 300000 * K, totalMovedBack: 0, createdAt: '2026-12-23T10:00:00Z' },
]
const beneficiaries = Array.from({ length: 4 }, (_, i) => ({ id: `b${i + 1}`, accountName: ['Funke Adebayo', 'Glory Adebayo', 'Mrs. Folashade Adebayo', 'Ikeja Electric (IKEDC)'][i], bankName: 'Zenith Bank PLC', bankCode: '057', accountNumber: '1029384857', status: 'active', category: categories[4], narration: 'Monthly upkeep', totalAllocated: 2610000 * K, createdAt: '2025-11-21T12:00:00Z' }))
const rules = [
  { id: 'r1', name: "Mother's Monthly Allowance", priority: 1, destinationType: 'beneficiary', beneficiaryId: 'b3', beneficiary: { id: 'b3', accountName: 'Mrs. Funke Adebayo', bankName: 'GTBank' }, method: 'fixed', value: 50000 * K, status: 'active', createdAt: '2025-11-21T12:00:00Z', updatedAt: '2025-11-21T12:00:00Z' },
  { id: 'r2', name: 'Freelance Tax Allocation', priority: 2, destinationType: 'wallet', walletId: 'w2', wallet: { id: 'w2', name: 'Tax & Compliance Reserve' }, method: 'percentage', value: 15, status: 'active', createdAt: '2025-11-21T12:00:00Z', updatedAt: '2025-11-21T12:00:00Z' },
  { id: 'r3', name: 'Emergency Fund', priority: 3, destinationType: 'wallet', walletId: 'w1', wallet: { id: 'w1', name: 'Emergency Fund' }, method: 'percentage', value: 10, status: 'active', createdAt: '2025-11-21T12:00:00Z', updatedAt: '2025-11-21T12:00:00Z' },
]
const tx = (i: number) => {
  const kinds = [
    { type: 'wallet_allocation', direction: 'debit', destinationName: 'Dec Trip Fund Wallet', category: 'Savings' },
    { type: 'beneficiary_transfer', direction: 'debit', destinationName: 'Transfer to Funke Adebayo', category: 'Food & Drinks' },
    { type: 'beneficiary_transfer', direction: 'debit', destinationName: 'Transfer to Glory Adebayo', category: 'Family Support' },
    { type: 'wallet_allocation', direction: 'debit', destinationName: 'Emergency Buffer Wallet', category: 'Emergency' },
    { type: 'salary_credit', direction: 'credit', destinationName: 'Transfer from Talent Nation', category: 'Salary' },
  ][i % 5]
  return { id: `t${i}`, reference: 'PAY-20261025-9901', amount: 850000 * K, status: 'successful', createdAt: '2025-11-21T12:00:00Z', ...kinds }
}
const txs = Array.from({ length: 23 }, (_, i) => tx(i))
const notifications = [{ id: 'n1', title: 'Split ₦47,500 to Emergency wallet account Lorem Ipsum is simply dummy.', read: false, createdAt: '2025-12-05T09:00:00Z' }]
const page = <T,>(items: T[], q: Record<string, unknown>) => {
  const limit = Number(q.limit ?? 10), pg = Number(q.page ?? 1)
  return { data: items.slice((pg - 1) * limit, pg * limit), meta: { total: items.length, page: pg, limit, totalPages: Math.ceil(items.length / limit) } }
}

export async function mock(path: string, method: string, _body: unknown, query: Record<string, unknown> = {}): Promise<unknown> {
  await new Promise((r) => setTimeout(r, 250))
  const e = empty()
  const route = `${method} ${path.replace(/\/[wbrtn]\d+(?=\/|$)/, '/:id')}`
  switch (route) {
    case 'POST /auth/login': return { accessToken: 'mock-token', user }
    case 'GET /auth/me': case 'GET /users/me': return e ? { ...user, kycStatus: 'not_started', onboarding: { emailVerified: true, kycStatus: 'not_started', setupCompleted: false } } : user
    case 'GET /users/me/profile': return { ...user, accountId: 'USER0842196', memberSince: '2024-01-12T10:00:00Z', tier: e ? 'Tier 1' : 'Tier 2' }
    case 'GET /kyc/status': return { status: e ? 'not_started' : 'approved', steps: {} }
    case 'GET /dashboard/summary': return e ? {} : { salaryAccount: { balance: 850000 * K, accountNumber: '1029382345', accountName: 'Paul Clarke' }, splitAllocation: { amount: 612500 * K, activeRules: 6, percentOfSalary: 72 }, wallets: { total: 1610000 * K, count: 3, targetCount: 4 }, nextSplitRun: { date: '2026-11-25', fundStatus: 'Unavailable' } }
    case 'GET /dashboard/cash-flow': return e ? { months: [] } : { total: 850000 * K, changePercent: 18, months: ['Jun 25', 'Jul 25', 'Aug 25', 'Sep 25', 'Oct 25', 'Nov 25', 'Dec 25', 'Jan 25', 'Feb 25'].map((m, i) => ({ month: m, wallets: [45, 0, 52, 32, 49, 0, 63, 30, 0][i] * 10000 * K, beneficiaries: [0, 50, 33, 0, 16, 31, 0, 46, 28][i] * 10000 * K })) }
    case 'GET /salary-account': return e ? { status: 'pending' } : { status: 'active', balance: 850000 * K, accountNumber: '1029384756', accountName: 'Paul Clarke', bankName: 'Providus Bank / PaySplit' }
    case 'GET /setup/income': return e ? null : { employerName: 'Talent Nation', monthlyAmount: 850000 * K, paydayDay: 28 }
    case 'GET /wallets': return { data: e ? [] : wallets }
    case 'GET /wallets/:id': return wallets.find((w) => path.includes(`/${w.id}`)) ?? wallets[0]
    case 'GET /wallets/:id/transactions': return page(txs.filter((t) => t.type !== 'beneficiary_transfer'), query)
    case 'GET /beneficiaries': return { data: e ? [] : beneficiaries }
    case 'GET /beneficiaries/:id': return beneficiaries.find((b) => path.includes(`/${b.id}`)) ?? beneficiaries[0]
    case 'GET /split-rules': return { data: e ? [] : rules }
    case 'GET /split-rules/summary': return e ? { monthlySalary: 0 } : { monthlySalary: 850000 * K, totalAllocated: 612500 * K, remainder: 237500 * K, wallets: 477500 * K, beneficiaries: 135000 * K }
    case 'GET /split-runs': return { data: [] }
    case 'GET /transactions': {
      const t = String(query.type ?? 'all'), d = String(query.direction ?? 'all'), q = String(query.search ?? '').toLowerCase()
      const list = txs
        .filter((x) => t === 'all' || (t === 'wallet' ? x.type !== 'beneficiary_transfer' : t === 'beneficiary' ? x.type === 'beneficiary_transfer' : x.type === 'salary_credit'))
        .filter((x) => d === 'all' || (d === 'in' ? x.direction === 'credit' : x.direction === 'debit'))
        .filter((x) => !q || `${x.destinationName} ${x.reference}`.toLowerCase().includes(q))
      return page(e ? [] : list, query)
    }
    case 'GET /beneficiaries/:id/transactions': return page(e ? [] : txs.filter((x) => x.type === 'beneficiary_transfer'), query)
    case 'GET /transactions/:id': return { ...txs[1], destinationName: 'Emergency Buffer', type: 'wallet_allocation', amount: 150000 * K, createdAt: '2026-10-25T09:00:00Z' }
    case 'GET /notifications': return { data: e ? [{ id: 'n0', title: 'Welcome to Paysplit your next step is to complete onboarding Lorem Ipsum is simply dummy.', read: false }] : notifications }
    case 'GET /users/me/notification-preferences': return { push: { splitRun: true, lowBalance: true, salaryReceived: true, marketing: false } }
    case 'GET /reference/categories': case 'GET /categories': return { data: categories }
    case 'GET /reference/banks': case 'GET /banks': return { data: [{ code: '057', name: 'Zenith Bank PLC' }, { code: '044', name: 'Access Bank' }] }
    case 'POST /beneficiaries/resolve': return { data: { accountName: 'Ali Dabbs' } }
    case 'GET /kyc/countries': case 'GET /countries': return { data: [{ code: 'NG', name: 'Nigeria', dialCode: '+234' }, { code: 'GH', name: 'Ghana', dialCode: '+233' }] }
    default: return method === 'GET' ? {} : { ok: true }
  }
}
