import { useMemo } from 'react'
import { EmployeeWorkspaceShell } from '../../components/employee/EmployeeWorkspaceShell'
import { Card } from '../../components/ui/Card'
import { useEmployeeWorkspace } from '../../context/EmployeeWorkspaceContext'
import { formatPercent } from '../../lib/format'

export function EmployeePerformance() {
  const { visibleCustomers, callHistory, followUps } = useEmployeeWorkspace()

  const metrics = useMemo(() => {
    const calls = callHistory.length
    const commitments = callHistory.filter((item) => item.outcome.toLowerCase().includes('promised')).length
    const pendingFollowUps = followUps.filter((item) => item.status === 'Open').length
    const collectedEligible = visibleCustomers.filter((item) => item.status === 'Paid').length
    const performance =
      visibleCustomers.length === 0 ? 0 : Math.round((collectedEligible / visibleCustomers.length) * 100)

    return {
      assigned: visibleCustomers.length,
      calls,
      commitments,
      pendingFollowUps,
      performance,
    }
  }, [callHistory, followUps, visibleCustomers])

  const items = [
    { label: 'Total Customers Assigned', value: String(metrics.assigned) },
    { label: 'Calls Completed', value: String(metrics.calls) },
    { label: 'Successful Payment Commitments', value: String(metrics.commitments) },
    { label: 'Pending Follow-ups', value: String(metrics.pendingFollowUps) },
    { label: 'Collection Performance', value: formatPercent(metrics.performance, 0) },
  ]

  return (
    <EmployeeWorkspaceShell
      title="My Performance"
      subtitle="Employee-level mock statistics for the current role and session."
    >
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item) => (
          <Card key={item.label} className="border border-slate-100 p-5">
            <p className="text-[15px] font-medium text-slate-500">{item.label}</p>
            <p className="font-display mt-2 text-[30px] font-bold text-slate-900">{item.value}</p>
          </Card>
        ))}
      </div>
    </EmployeeWorkspaceShell>
  )
}