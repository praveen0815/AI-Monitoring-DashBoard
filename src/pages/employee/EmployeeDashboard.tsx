import { CalendarClock, PhoneCall, Target, Users, Wallet } from 'lucide-react'
import { useMemo } from 'react'
import { EmployeeWorkspaceShell } from '../../components/employee/EmployeeWorkspaceShell'
import { Card } from '../../components/ui/Card'
import { useEmployeeWorkspace } from '../../context/EmployeeWorkspaceContext'
import { cn } from '../../lib/cn'
import { formatINR } from '../../lib/format'

export function EmployeeDashboard() {
  const { visibleCustomers, callHistory, followUps } = useEmployeeWorkspace()

  const stats = useMemo(() => {
    const overdue = visibleCustomers.filter((row) => row.status === 'Overdue').length
    const pending = visibleCustomers.filter((row) => ['Pending', 'Partially Paid'].includes(row.status)).length
    const commitments = callHistory.filter((row) => row.outcome.toLowerCase().includes('promised')).length
    const openFollowUps = followUps.filter((row) => row.status === 'Open').length
    const pendingValue = visibleCustomers
      .filter((row) => row.status !== 'Paid')
      .reduce((sum, row) => sum + row.emiAmount, 0)

    return {
      assigned: visibleCustomers.length,
      overdue,
      pending,
      calls: callHistory.length,
      commitments,
      openFollowUps,
      pendingValue,
    }
  }, [callHistory, followUps, visibleCustomers])

  return (
    <EmployeeWorkspaceShell
      title="Employee Dashboard"
      subtitle="Your branch recovery queue, simulated calls, and follow-ups for this session."
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <StatCard icon={Users} label="Assigned Customers" value={String(stats.assigned)} tone="blue" />
        <StatCard icon={Wallet} label="Pending Collections" value={formatINR(stats.pendingValue, true)} tone="orange" />
        <StatCard icon={Target} label="Overdue Customers" value={String(stats.overdue)} tone="rose" />
        <StatCard icon={PhoneCall} label="Calls Completed" value={String(stats.calls)} tone="green" />
        <StatCard icon={CalendarClock} label="Payment Commitments" value={String(stats.commitments)} tone="purple" />
        <StatCard icon={CalendarClock} label="Upcoming Follow-ups" value={String(stats.openFollowUps)} tone="cyan" />
      </div>

      <Card className="mt-5 p-5">
        <h2 className="font-display text-[19px] font-semibold text-slate-900">Quick focus</h2>
        <p className="mt-1 text-[15px] text-slate-500">
          {stats.pending} accounts are due soon and {stats.overdue} are overdue in your current access scope.
        </p>
      </Card>
    </EmployeeWorkspaceShell>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Users
  label: string
  value: string
  tone: 'blue' | 'orange' | 'rose' | 'green' | 'purple' | 'cyan'
}) {
  const accents = {
    blue: 'bg-blue-50 text-brand-600 border-blue-100',
    orange: 'bg-amber-50 text-amber-600 border-amber-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100',
    green: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    purple: 'bg-violet-50 text-violet-600 border-violet-100',
    cyan: 'bg-cyan-50 text-cyan-600 border-cyan-100',
  }

  const [surface, iconFg, border] = accents[tone].split(' ')

  return (
    <Card className={cn('border p-5', border)}>
      <div className={cn('flex h-11 w-11 items-center justify-center rounded-2xl', surface, iconFg)}>
        <Icon size={22} />
      </div>
      <p className="mt-4 text-[15px] font-medium text-slate-500">{label}</p>
      <p className="font-display mt-1 text-[30px] font-bold leading-none text-slate-900">{value}</p>
    </Card>
  )
}