import { Bell, CalendarRange, ChevronDown, LogOut, Menu, PanelLeft, Settings, User } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useDemo } from '../../context/DemoContext'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { Select } from '../ui/Select'

const titles: Record<string, { title: string; subtitle: string }> = {
  '/': {
    title: 'Welcome, Chairman',
    subtitle: "Here's what's happening across your NBFC today.",
  },
  '/branches': { title: 'Branch Overview', subtitle: 'Network health across InTalksAI branches.' },
  '/collections': { title: 'Collections', subtitle: 'Track recoveries, PTPs and pending book.' },
  '/loans': { title: 'Loan Pipeline', subtitle: 'Applications moving from intake to disbursement.' },
  '/team': { title: 'Team Performance', subtitle: 'Agents, quality scores and productivity.' },
  '/assistant': { title: 'AI Assistant', subtitle: 'Beta copilot for executive briefings.' },
  '/reports': { title: 'Reports', subtitle: 'MIS packs and analytics for the board.' },
  '/workflows': { title: 'Workflow', subtitle: 'Org chain from Chairman to Collection Agent.' },
  '/notifications': { title: 'Notifications', subtitle: 'Collection, loan, agent, branch and system alerts.' },
  '/settings': { title: 'Settings', subtitle: 'Profile, company, branches and demo preferences.' },
  '/workspace': {
    title: 'Employee Workspace',
    subtitle: 'Branch employee dashboard for customers, calls, and follow-ups.',
  },
  '/workspace/customers': {
    title: 'My Customers',
    subtitle: 'Customer directory, details, and Trigger Call for simulated recovery.',
  },
  '/workspace/call-history': { title: 'Call History', subtitle: 'Completed calls and AI-generated summaries.' },
  '/workspace/follow-ups': { title: 'Follow-ups', subtitle: 'Payment commitments and follow-up scheduling.' },
  '/workspace/performance': { title: 'My Performance', subtitle: 'Session metrics for collection activity.' },
}

export function Header({
  onMenu,
  onCollapse,
}: {
  onMenu: () => void
  onCollapse: () => void
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const { period, setPeriod, unreadCount, notify } = useDemo()
  const meta = titles[location.pathname] ?? titles['/']
  const isHome = location.pathname === '/'

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="flex items-center justify-between gap-4 px-4 py-3.5 lg:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            onClick={onMenu}
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>
          <button
            type="button"
            className="hidden rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:block"
            onClick={onCollapse}
            aria-label="Collapse sidebar"
          >
            <PanelLeft size={20} />
          </button>
          <Avatar name="Chairman" size="lg" className="ring-2 ring-white shadow-sm" />
          <div className="min-w-0">
            <h2 className="font-display truncate text-[20px] leading-tight font-bold text-slate-900 sm:text-[22px]">{meta.title}</h2>
            <p className="truncate text-[14px] leading-5 text-slate-500 sm:text-[15px]">{meta.subtitle}</p>
          </div>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <div className="flex items-center gap-2">
            <CalendarRange size={18} className="text-slate-400" />
            <Select
              value={period}
              onChange={(value) => {
                setPeriod(value)
                notify({
                  title: 'Date range updated',
                  description: isHome
                    ? 'Executive figures now reflect the selected period.'
                    : 'Dashboard filters will use this range.',
                  tone: 'info',
                })
              }}
              options={[
                { value: 'today', label: 'Today' },
                { value: 'week', label: 'This week' },
                { value: 'mtd', label: 'This month' },
                { value: 'qtd', label: 'This quarter' },
              ]}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            className="relative px-2.5"
            onClick={() => navigate('/notifications')}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 ? (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[12px] leading-none font-bold text-white">
                {unreadCount}
              </span>
            ) : null}
          </Button>
          <ProfileMenu />
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Button variant="secondary" className="relative px-2.5" onClick={() => navigate('/notifications')}>
            <Bell size={18} />
            {unreadCount > 0 ? (
              <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-rose-500" />
            ) : null}
          </Button>
          <ProfileMenu compact />
        </div>
      </div>
    </header>
  )
}

function ProfileMenu({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { notify } = useDemo()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDoc = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1.5 hover:bg-slate-50"
      >
        <Avatar name="Chairman" size="sm" />
        {!compact ? (
          <>
            <span className="text-left">
              <span className="block text-[15px] leading-5 font-semibold text-slate-800">Chairman</span>
              <span className="block text-[13px] leading-4 text-slate-400">InTalksAI</span>
            </span>
            <ChevronDown size={16} className={cn('text-slate-400', open && 'rotate-180')} />
          </>
        ) : null}
      </button>
      {open ? (
        <div className="card-shadow absolute right-0 z-40 mt-2 w-52 overflow-hidden rounded-xl border border-slate-100 bg-white py-1">
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3.5 py-2.5 text-[15px] text-slate-700 hover:bg-slate-50"
            onClick={() => {
              notify({ title: 'Profile', description: 'Chairman profile is a demo view.', tone: 'info' })
              setOpen(false)
            }}
          >
            <User size={18} /> View profile
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3.5 py-2.5 text-[15px] text-slate-700 hover:bg-slate-50"
            onClick={() => {
              navigate('/settings')
              setOpen(false)
            }}
          >
            <Settings size={18} /> Settings
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3.5 py-2.5 text-[15px] text-rose-600 hover:bg-rose-50"
            onClick={() => {
              notify({
                title: 'Signed in for demo',
                description: 'Sign-out is disabled in this frontend showcase.',
                tone: 'warning',
              })
              setOpen(false)
            }}
          >
            <LogOut size={18} /> Sign out
          </button>
        </div>
      ) : null}
    </div>
  )
}
