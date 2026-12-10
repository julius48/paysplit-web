import clsx from 'clsx'
import { Bell } from 'lucide-react'
import { toast } from 'sonner'
import { qk, useApiMutation, useNotifications } from '../../api/hooks'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { PageHeader } from '../../components/ui/PageHeader'
import { EmptyState, QueryState } from '../../components/ui/States'
import { api, errorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'

export function NotificationsPage() {
  const q = useNotifications()
  const readOne = useApiMutation((id: string) => api(`/notifications/${id}/read`, { method: 'POST' }), [qk.notifications])
  const readAll = useApiMutation(() => api('/notifications/read-all', { method: 'POST' }), [qk.notifications])
  const unread = (q.data ?? []).filter((n) => !(n.read ?? n.isRead ?? n.readAt)).length

  return (
    <>
      <PageHeader
        title="Notifications"
        crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Notifications' }]}
        actions={<Button variant="secondary" disabled={!unread} loading={readAll.isPending} onClick={() => readAll.mutate(undefined, { onError: (e) => toast.error(errorMessage(e)) })}>Mark all as read</Button>}
      />
      <Card className="overflow-hidden">
        <QueryState query={q} isEmpty={(d) => d.length === 0} empty={<EmptyState icon={<Bell className="size-6" />} title="You’re all caught up" description="We’ll let you know when salary arrives, splits run or a transfer needs attention." />}>
          {(items) => (
            <ul className="divide-y divide-line">
              {items.map((n) => {
                const isRead = !!(n.read ?? n.isRead ?? n.readAt)
                return (
                  <li key={n.id} className={clsx('flex gap-4 px-5 py-4', !isRead && 'bg-brand-soft/50')}>
                    <span className={clsx('mt-2 size-2 shrink-0 rounded-full', isRead ? 'bg-transparent' : 'bg-brand')} aria-hidden />
                    <div className="min-w-0 flex-1">
                      {/* Rendered as text: React escapes it, so notification content can't inject markup. */}
                      <p className={clsx('text-ink', !isRead && 'font-medium')}>{n.title ?? n.type ?? 'Notification'}{!isRead && <span className="sr-only"> (unread)</span>}</p>
                      {(n.message ?? n.body) && <p className="mt-0.5 text-sm text-ink-2">{n.message ?? n.body}</p>}
                      <p className="mt-1 text-xs text-muted">{formatDateTime(n.createdAt)}</p>
                    </div>
                    {!isRead && <Button variant="ghost" size="sm" onClick={() => readOne.mutate(n.id)}>Mark read</Button>}
                  </li>
                )
              })}
            </ul>
          )}
        </QueryState>
      </Card>
    </>
  )
}
