import clsx from 'clsx'
import { useState } from 'react'
import { toast } from 'sonner'
import { qk, useApiMutation, useNotifications } from '../../api/hooks'
import { Button } from '../../components/ui/Button'
import { MaskIcon } from '../../components/ui/MaskIcon'
import { PageBody, PageHeader } from '../../components/ui/PageHeader'
import { EmptyState, QueryState } from '../../components/ui/States'
import { FilterTabs, TableCard } from '../../components/ui/Table'
import { api, errorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'

type Filter = 'all' | 'unread'

/** Notification centre in the app's page frame (Figma has no dedicated screen): grey table card, white list. */
export function NotificationsPage() {
  const q = useNotifications()
  const [filter, setFilter] = useState<Filter>('all')
  const readOne = useApiMutation((id: string) => api(`/notifications/${id}/read`, { method: 'POST' }), [qk.notifications])
  const readAll = useApiMutation(() => api('/notifications/read-all', { method: 'POST' }), [qk.notifications])
  const isRead = (n: { read?: boolean; isRead?: boolean; readAt?: string | null }) => !!(n.read ?? n.isRead ?? n.readAt)
  const unread = (q.data ?? []).filter((n) => !isRead(n)).length

  return (
    <>
      <PageHeader title="Notifications" crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Notifications' }]} />
      <PageBody>
        <TableCard
          title={<>All Notifications{unread > 0 && <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">{unread} unread</span>}</>}
          tools={
            <>
              <FilterTabs label="Show" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }]} />
              <Button variant="secondary" size="sm" disabled={!unread} loading={readAll.isPending} onClick={() => readAll.mutate(undefined, { onError: (e) => toast.error(errorMessage(e)) })}>Mark all as read</Button>
            </>
          }
        >
          <QueryState
            query={q}
            isEmpty={(d) => d.filter((n) => filter === 'all' || !isRead(n)).length === 0}
            empty={<EmptyState icon={<MaskIcon name="notification" size={24} />} title="You’re all caught up" description="We’ll let you know when salary arrives, splits run or a transfer needs attention." />}
          >
            {(items) => (
              <ul className="divide-y divide-line">
                {items.filter((n) => filter === 'all' || !isRead(n)).map((n) => {
                  const read = isRead(n)
                  return (
                    <li key={n.id} className="flex items-start gap-4 px-5 py-4">
                      <span className={clsx('grid size-10 shrink-0 place-items-center rounded-xl', read ? 'bg-panel text-[#888]' : 'bg-brand-soft text-brand')}>
                        <MaskIcon name="notification" size={20} />
                      </span>
                      <div className="min-w-0 flex-1">
                        {/* Rendered as text: React escapes it, so notification content can't inject markup. */}
                        <p className={clsx('text-base text-ink', !read && 'font-medium')}>
                          {n.title ?? n.type ?? 'Notification'}
                          {!read && <span className="sr-only"> (unread)</span>}
                        </p>
                        {(n.message ?? n.body) && <p className="mt-0.5 text-sm text-ink-2">{n.message ?? n.body}</p>}
                        <p className="mt-1 text-xs text-muted">{formatDateTime(n.createdAt)}</p>
                      </div>
                      {!read && (
                        <button type="button" className="shrink-0 rounded-lg px-2 py-1 text-sm font-medium text-brand hover:bg-brand-soft" onClick={() => readOne.mutate(n.id)}>
                          Mark read
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </QueryState>
        </TableCard>
      </PageBody>
    </>
  )
}
