import {
  BarChart3,
  Bell,
  Building2,
  GitBranch,
  History,
  LayoutDashboard,
  LineChart,
  Settings,
  Sparkles,
  UserCircle,
  Users,
  Wallet,
  Workflow,
  CalendarClock,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'

type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  badge?: string
}

const managementItems: NavItem[] = [
  { to: '/', label: 'Executive Dashboard', icon: LayoutDashboard },
  { to: '/branches', label: 'Branch Overview', icon: Building2 },
  { to: '/collections', label: 'Collections', icon: Wallet },
  { to: '/loans', label: 'Loan Pipeline', icon: GitBranch },
  { to: '/team', label: 'Team Performance', icon: Users },
  { to: '/assistant', label: 'AI Assistant', icon: Sparkles, badge: 'Beta' },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/workflows', label: 'Workflow', icon: Workflow },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const employeeItems: NavItem[] = [
  { to: '/workspace', label: 'Employee Dashboard', icon: LayoutDashboard },
  { to: '/workspace/customers', label: 'My Customers', icon: UserCircle },
  { to: '/workspace/call-history', label: 'Call History', icon: History },
  { to: '/workspace/follow-ups', label: 'Follow-ups', icon: CalendarClock },
  { to: '/workspace/performance', label: 'My Performance', icon: LineChart },
]

function SidebarNav({ items, collapsed }: { items: NavItem[]; collapsed: boolean }) {
  return (
    <>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/' || item.to === '/workspace'}
          title={item.label}
          className={({ isActive }) =>
            cn(
              'flex items-center rounded-xl transition',
              collapsed
                ? 'min-h-[52px] justify-center px-0 py-3'
                : 'min-h-[60px] gap-[17px] px-5 py-3.5',
              isActive
                ? 'bg-brand-600 text-white shadow-md shadow-brand-900/35'
                : 'text-slate-400 hover:bg-white/5 hover:text-white',
            )
          }
        >
          {({ isActive }) => (
            <>
              <item.icon
                size={isActive ? 25 : 24}
                strokeWidth={isActive ? 2.5 : 2.25}
                className="shrink-0"
                aria-hidden
              />
              {!collapsed ? (
                <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
                  <span
                    className={cn(
                      'leading-snug',
                      isActive ? 'text-[18px] font-semibold text-white' : 'text-[17px] font-medium',
                    )}
                  >
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span className="shrink-0 rounded-full bg-cyan-400/20 px-[10px] py-[5px] text-[12px] font-bold leading-none tracking-wide text-cyan-100 uppercase">
                      {item.badge}
                    </span>
                  ) : null}
                </span>
              ) : null}
            </>
          )}
        </NavLink>
      ))}
    </>
  )
}

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  return (
    <aside className="flex h-full w-full min-w-0 flex-col bg-navy-900 text-slate-300">
      <div
        className={cn(
          'flex shrink-0 items-center border-b border-white/5',
          collapsed ? 'h-[88px] justify-center px-3' : 'h-[105px] gap-[18px] px-[22px]',
        )}
      >
        <div
          className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-brand-600 font-display text-[22px] font-extrabold leading-none text-white"
          title="InTalksAI Monitoring Dashboard"
        >
          IA
        </div>
        {!collapsed ? (
          <div className="min-w-0 flex-1">
            <p className="font-display text-[24px] leading-tight font-bold tracking-wide text-white">InTalksAI</p>
            <p className="mt-1 text-[14px] font-semibold tracking-[0.12em] text-sky-300 uppercase">Monitoring</p>
          </div>
        ) : null}
      </div>

      <nav
        className={cn(
          'sidebar-scroll min-h-0 flex-1 overflow-y-auto py-5',
          collapsed ? 'space-y-2.5 px-2' : 'space-y-2.5 px-[18px]',
        )}
      >
        <SidebarNav items={managementItems} collapsed={collapsed} />
        <div
          className={cn('my-4 border-t border-white/10', collapsed ? 'mx-1' : 'mx-0')}
          role="presentation"
        />
        {!collapsed ? (
          <p className="mb-2 px-2 text-[13px] font-bold tracking-[0.14em] text-sky-300/90 uppercase">Employee Workspace</p>
        ) : null}
        <SidebarNav items={employeeItems} collapsed={collapsed} />
      </nav>

      <div className={cn('mt-auto shrink-0 border-t border-white/5 px-4 pb-5 pt-4', collapsed && 'px-3')}>
        <div
          className={cn(
            'flex items-center rounded-2xl bg-white/5',
            collapsed ? 'min-h-[72px] justify-center p-3' : 'min-h-[82px] gap-4 px-4 py-3.5',
          )}
        >
          <Avatar
            name="Chairman"
            className={cn(
              'shrink-0 bg-navy-800',
              collapsed ? 'h-11 w-11 text-[15px]' : 'h-12 w-12 text-[16px]',
            )}
          />
          {!collapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[17px] font-semibold leading-5 text-white">Chairman</p>
              <p className="mt-0.5 truncate text-[14px] leading-5 text-slate-400">InTalksAI Monitor</p>
            </div>
          ) : null}
        </div>
      </div>
    </aside>
  )
}

export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-40 md:hidden">
      <button type="button" className="absolute inset-0 bg-slate-950/50" onClick={onClose} aria-label="Close menu" />
      <div className="relative h-full w-[300px] max-w-[92vw] min-w-[280px] bg-navy-900 shadow-2xl">
        <Sidebar collapsed={false} />
      </div>
    </div>
  )
}