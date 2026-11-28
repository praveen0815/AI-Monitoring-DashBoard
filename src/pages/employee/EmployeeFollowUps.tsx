import { EmployeeWorkspaceShell } from '../../components/employee/EmployeeWorkspaceShell'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useEmployeeWorkspace } from '../../context/EmployeeWorkspaceContext'
import type { FollowUpStatus } from '../../features/branchCalling/types'

export function EmployeeFollowUps() {
  const { followUps, updateFollowUpStatus, visibleCustomers } = useEmployeeWorkspace()

  const scoped = followUps.filter((item) => visibleCustomers.some((customer) => customer.customerId === item.customerId))

  return (
    <EmployeeWorkspaceShell
      title="Follow-ups"
      subtitle="Payment commitments and follow-up dates from calls and the demo ledger."
    >
      <Card className="overflow-hidden">
        {scoped.length === 0 ? (
          <p className="px-5 py-12 text-center text-[15px] text-slate-500">No follow-ups in your customer scope.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {scoped.map((item) => (
              <div key={item.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[16px] font-semibold text-slate-900">{item.customerName}</p>
                  <p className="text-[14px] text-slate-600">
                    <span className="font-medium text-slate-700">Promised amount:</span> {item.promisedAmount}
                  </p>
                  <p className="text-[14px] text-slate-600">
                    <span className="font-medium text-slate-700">Promised payment date:</span> {item.promisedDate}
                  </p>
                  <p className="text-[13px] text-slate-500">
                    <span className="font-medium text-slate-600">Follow-up date:</span> {item.followUpDate}
                  </p>
                  {item.notes ? <p className="mt-1 text-[13px] text-violet-800">{item.notes}</p> : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={item.status === 'Completed' ? 'success' : item.status === 'Rescheduled' ? 'info' : 'warning'}
                    className="text-[13px]"
                  >
                    {item.status}
                  </Badge>
                  {(['Open', 'Rescheduled', 'Completed'] as FollowUpStatus[]).map((status) => (
                    <Button
                      key={status}
                      variant={item.status === status ? 'primary' : 'secondary'}
                      className="text-[13px]"
                      onClick={() => updateFollowUpStatus(item.id, status)}
                    >
                      {status}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </EmployeeWorkspaceShell>
  )
}