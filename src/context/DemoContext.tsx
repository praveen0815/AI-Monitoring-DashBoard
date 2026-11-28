import { createContext, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { notificationsSeed } from '../data/ops'
import type { AppNotification } from '../types'

type Tone = 'success' | 'info' | 'warning'

interface ToastItem {
  id: string
  title: string
  description?: string
  tone: Tone
}

interface DemoContextValue {
  period: string
  setPeriod: (value: string) => void
  notify: (toast: Omit<ToastItem, 'id'>) => void
  notifications: AppNotification[]
  unreadCount: number
  markRead: (id: string) => void
  markAllRead: () => void
  deleteNotification: (id: string) => void
}

const DemoContext = createContext<DemoContextValue | null>(null)

export function DemoProvider({ children }: { children: ReactNode }) {
  const [period, setPeriod] = useState('today')
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [notifications, setNotifications] = useState(notificationsSeed)

  const notify = (toast: Omit<ToastItem, 'id'>) => {
    const id = crypto.randomUUID()
    setToasts((current) => [...current, { ...toast, id }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id))
    }, 3200)
  }

  const markRead = (id: string) => {
    setNotifications((current) =>
      current.map((item) => (item.id === id ? { ...item, read: true } : item)),
    )
  }

  const markAllRead = () => {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })))
  }

  const deleteNotification = (id: string) => {
    setNotifications((current) => current.filter((item) => item.id !== id))
  }

  const unreadCount = notifications.filter((item) => !item.read).length

  const value = useMemo(
    () => ({
      period,
      setPeriod,
      notify,
      notifications,
      unreadCount,
      markRead,
      markAllRead,
      deleteNotification,
    }),
    [period, notifications, unreadCount],
  )

  return (
    <DemoContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-5 bottom-5 z-50 flex w-[min(100%-2rem,360px)] flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto card-shadow rounded-2xl border border-white bg-white px-4 py-3"
          >
            <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
            {toast.description ? (
              <p className="mt-0.5 text-sm text-slate-500">{toast.description}</p>
            ) : null}
            <div
              className={
                toast.tone === 'success'
                  ? 'mt-2 h-1 rounded-full bg-emerald-400'
                  : toast.tone === 'warning'
                    ? 'mt-2 h-1 rounded-full bg-amber-400'
                    : 'mt-2 h-1 rounded-full bg-sky-400'
              }
            />
          </div>
        ))}
      </div>
    </DemoContext.Provider>
  )
}

export function useDemo() {
  const value = useContext(DemoContext)
  if (!value) throw new Error('useDemo must be used within DemoProvider')
  return value
}
