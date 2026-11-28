import { Bell, Building2, Check, CheckCheck, ClipboardCheck, Server, Trash2, UserRoundCheck, Wallet } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { useDemo } from '../context/DemoContext'
import { cn } from '../lib/cn'
import { formatDateTime } from '../lib/format'
import type { NotificationKind, StatusTone } from '../types'

const categories: {
  id: NotificationKind
  icon: typeof Wallet
  accent: string
  tone: StatusTone
}[] = [
  { id: 'Collection Alerts', icon: Wallet, accent: 'bg-amber-50 text-amber-600', tone: 'warning' },
  { id: 'Pending Loan Approvals', icon: ClipboardCheck, accent: 'bg-sky-50 text-sky-600', tone: 'info' },
  { id: 'Agent Task Updates', icon: UserRoundCheck, accent: 'bg-violet-50 text-violet-600', tone: 'purple' },
  { id: 'Branch Performance Alerts', icon: Building2, accent: 'bg-rose-50 text-rose-600', tone: 'danger' },
  { id: 'System Notifications', icon: Server, accent: 'bg-slate-100 text-slate-600', tone: 'neutral' },
]

type Filter = 'all' | 'unread' | NotificationKind

export function Notifications() {
  const { notifications, markRead, markAllRead, deleteNotification, unreadCount, notify } = useDemo()
  const [filter, setFilter] = useState<Filter>('all')

  const counts = useMemo(() => {
    return Object.fromEntries(
      categories.map((item) => [
        item.id,
        {
          total: notifications.filter((row) => row.kind === item.id).length,
          unread: notifications.filter((row) => row.kind === item.id && !row.read).length,
        },
      ]),
    ) as Record<NotificationKind, { total: number; unread: number }>
  }, [notifications])

  const filtered = useMemo(() => {
    return notifications.filter((item) => {
      if (filter === 'all') return true
      if (filter === 'unread') return !item.read
      return item.kind === filter
    })
  }, [filter, notifications])

  const markAll = () => {
    markAllRead()
    notify({
      title: 'All marked as read',
      description: 'Unread flags cleared in this browser session only.',
      tone: 'success',
    })
  }

  const remove = (id: string, title: string) => {
    deleteNotification(id)
    notify({
      title: 'Notification deleted',
      description: `${title} was removed from this demo inbox.`,
      tone: 'info',
    })
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Collection, loan, agent, branch and system alerts for the GroupLoan demo tenant."
        actions={
          <Button variant="secondary" onClick={markAll} disabled={unreadCount === 0}>
            <CheckCheck size={16} />
            Mark all as read
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {categories.map((item) => {
          const Icon = item.icon
          const active = filter === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter((current) => (current === item.id ? 'all' : item.id))}
              className={cn(
                'card-shadow rounded-2xl border p-4 text-left transition',
                active ? 'border-brand-500 bg-brand-50' : 'border-white/80 bg-white hover:bg-slate-50',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={cn('flex h-10 w-10 items-center justify-center rounded-2xl', item.accent)}>
                  <Icon size={18} />
                </span>
                {counts[item.id].unread > 0 ? (
                  <Badge tone="info">{counts[item.id].unread} unread</Badge>
                ) : (
                  <Badge tone="neutral">Caught up</Badge>
                )}
              </div>
              <h3 className="font-display mt-3 text-[16px] font-semibold text-slate-900">{item.id}</h3>
              <p className="mt-0.5 text-xs text-slate-500">{counts[item.id].total} in inbox</p>
            </button>
          )
        })}
      </div>

      <div className="mt-5 mb-4 flex flex-wrap gap-2">
        {(['all', 'unread'] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={
              filter === item
                ? 'rounded-full bg-navy-900 px-4 py-2 text-[15px] font-semibold text-white'
                : 'rounded-full bg-white px-4 py-2 text-[15px] font-medium text-slate-600 ring-1 ring-slate-200'
            }
          >
            {item === 'all' ? 'All' : `Unread (${unreadCount})`}
          </button>
        ))}
        {categories.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={
              filter === item.id
                ? 'rounded-full bg-navy-900 px-4 py-2 text-[15px] font-semibold text-white'
                : 'rounded-full bg-white px-4 py-2 text-[15px] font-medium text-slate-600 ring-1 ring-slate-200'
            }
          >
            {item.id}
          </button>
        ))}
      </div>

      <Card>
        {filtered.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="Nothing in this tray"
            description="You are caught up for this filter. New demo alerts stay in local React state only."
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const meta = categories.find((row) => row.id === item.kind)
              return (
                <li
                  key={item.id}
                  className={cn('flex items-start justify-between gap-4 px-5 py-4', !item.read && 'bg-sky-50/40')}
                >
                  <div className="min-w-0">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900">{item.title}</p>
                      <Badge tone={item.read ? 'neutral' : 'info'}>{item.read ? 'Read' : 'Unread'}</Badge>
                      <Badge tone={meta?.tone ?? 'neutral'}>{item.kind}</Badge>
                    </div>
                    <p className="text-sm text-slate-600">{item.description}</p>
                    <p className="mt-1 text-xs text-slate-400">{formatDateTime(item.time)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {!item.read ? (
                      <Button
                        variant="ghost"
                        onClick={() => {
                          markRead(item.id)
                          notify({
                            title: 'Marked as read',
                            description: item.title,
                            tone: 'success',
                          })
                        }}
                      >
                        <Check size={15} />
                        Mark as read
                      </Button>
                    ) : null}
                    <Button variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => remove(item.id, item.title)}>
                      <Trash2 size={15} />
                      Delete
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}
