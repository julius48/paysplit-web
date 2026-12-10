import * as Tabs from '@radix-ui/react-tabs'
import { Plus, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useBeneficiaries, useWallets } from '../../api/hooks'
import { StatusBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/PageHeader'
import { Segmented } from '../../components/ui/Segmented'
import { EmptyState, QueryState } from '../../components/ui/States'
import { maskAccount } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import { BeneficiaryFormModal } from './BeneficiaryFormModal'
import { WalletFormModal } from './WalletFormModal'
import { ACCENTS, WalletIcon } from './walletStyle'

export function DestinationsPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'beneficiaries' ? 'beneficiaries' : 'wallets'
  const [walletOpen, setWalletOpen] = useState(false)
  const [benOpen, setBenOpen] = useState(false)

  useEffect(() => {
    const c = params.get('create')
    if (c === 'wallet') setWalletOpen(true)
    if (c === 'beneficiary') setBenOpen(true)
    if (c) { params.delete('create'); setParams(params, { replace: true }) }
  }, [params, setParams])

  return (
    <>
      <PageHeader
        title="Destinations"
        crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Destination' }]}
        actions={tab === 'wallets'
          ? <Button onClick={() => setWalletOpen(true)}><Plus className="size-4" aria-hidden /> Create New Wallet</Button>
          : <Button onClick={() => setBenOpen(true)}><Plus className="size-4" aria-hidden /> Add Beneficiary</Button>}
      />
      <Tabs.Root value={tab} onValueChange={(v) => setParams(v === 'wallets' ? {} : { tab: v }, { replace: true })}>
        <Tabs.List aria-label="Destination type" className="mb-5 inline-flex rounded-xl border border-line bg-white p-1">
          {[['wallets', 'My Wallets'], ['beneficiaries', 'Beneficiaries']].map(([v, l]) => (
            <Tabs.Trigger key={v} value={v} className="rounded-lg px-4 py-2 text-sm text-ink-2 data-[state=active]:bg-brand-soft data-[state=active]:font-semibold data-[state=active]:text-brand">{l}</Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content value="wallets"><WalletsGrid onCreate={() => setWalletOpen(true)} /></Tabs.Content>
        <Tabs.Content value="beneficiaries"><BeneficiaryList onCreate={() => setBenOpen(true)} /></Tabs.Content>
      </Tabs.Root>
      <WalletFormModal open={walletOpen} onOpenChange={setWalletOpen} />
      <BeneficiaryFormModal open={benOpen} onOpenChange={setBenOpen} />
    </>
  )
}

function WalletsGrid({ onCreate }: { onCreate: () => void }) {
  const q = useWallets()
  return (
    <QueryState query={q} isEmpty={(d) => d.length === 0} empty={<Card><EmptyState title="No wallets yet" description="Wallets let PaySplit set money aside for rent, savings or a trip — automatically, every payday." action={<Button size="sm" onClick={onCreate}>Create your first wallet</Button>} /></Card>}>
      {(wallets) => (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {wallets.map((w) => {
            const bal = w.balance ?? w.availableBalance ?? 0
            const pct = w.targetAmount ? Math.min(100, Math.round((bal / w.targetAmount) * 100)) : null
            return (
              <li key={w.id}>
                <Link to={`/destinations/wallets/${w.id}`} className={`flex h-full flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-gradient-to-b ${ACCENTS[w.accentColor ?? 'blue']?.soft ?? ''} to-white p-5 hover:shadow-md`}>
                  <div className="flex items-center gap-3">
                    <WalletIcon color={w.accentColor} />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{w.name}</p>
                      <p className="text-xs text-ink-2">{w.category?.name}</p>
                    </div>
                  </div>
                  <p className="text-2xl font-semibold">{formatMoney(bal)}</p>
                  {pct !== null ? (
                    <div>
                      <div className="h-2 overflow-hidden rounded-full bg-white" role="progressbar" aria-label={`${w.name} target progress`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                        <div className="h-full rounded-full bg-brand-accent" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-1.5 text-xs text-ink-2">{pct}% of {formatMoney(w.targetAmount)} target</p>
                    </div>
                  ) : <p className="text-xs text-ink-2">No target set</p>}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </QueryState>
  )
}

function BeneficiaryList({ onCreate }: { onCreate: () => void }) {
  const [status, setStatus] = useState<'all' | 'active' | 'paused'>('all')
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  useEffect(() => { const t = setTimeout(() => setDebounced(search), 300); return () => clearTimeout(t) }, [search])
  const q = useBeneficiaries({ status: status === 'all' ? undefined : status, search: debounced || undefined })
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-end sm:justify-between">
        <Segmented label="Filter beneficiaries" value={status} onChange={setStatus} options={[{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }]} />
        <div className="sm:w-72"><Input label="Search beneficiaries" type="search" prefix={<Search className="size-4" />} value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      </div>
      <QueryState query={q} isEmpty={(d) => d.length === 0} empty={<EmptyState title={debounced || status !== 'all' ? 'No beneficiaries match' : 'No beneficiaries saved'} description="Save the people or businesses you send money to every month." action={!debounced && status === 'all' ? <Button size="sm" onClick={onCreate}>Add beneficiary</Button> : undefined} />}>
        {(list) => (
          <ul className="divide-y divide-line border-t border-line">
            {list.map((b) => (
              <li key={b.id}>
                <Link to={`/destinations/beneficiaries/${b.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-canvas">
                  <span className="grid size-10 place-items-center rounded-full bg-ink text-sm font-semibold text-white" aria-hidden>{(b.accountName ?? b.name ?? '?').slice(0, 1)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{b.accountName ?? b.name}</p>
                    <p className="text-sm text-ink-2">{b.bankName} · {maskAccount(b.accountNumber)}</p>
                  </div>
                  <span className="hidden text-sm text-ink-2 sm:block">{b.category?.name}</span>
                  <StatusBadge status={b.status ?? 'active'} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </Card>
  )
}
