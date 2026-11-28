import { useState } from 'react'
import { CallSummaryModal } from '../../components/employee/CallSummaryModal'
import { EmployeeWorkspaceShell } from '../../components/employee/EmployeeWorkspaceShell'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useEmployeeWorkspace } from '../../context/EmployeeWorkspaceContext'
import { formatDateTime } from '../../lib/format'
import type { CallHistoryEntry } from '../../features/branchCalling/types'

export function EmployeeCallHistory() {
  const { callHistory } = useEmployeeWorkspace()
  const [preview, setPreview] = useState<CallHistoryEntry | null>(null)

  return (
    <EmployeeWorkspaceShell
      title="Call History"
      subtitle="Session call log with AI-generated summaries from completed simulated calls."
    >
      <Card className="overflow-hidden p-0">
        {callHistory.length === 0 ? (
          <p className="px-5 py-12 text-center text-[15px] text-slate-500">
            No calls yet. Start from My Customers and use Trigger Call on an authorized account.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-[15px]">
              <thead className="border-b border-slate-100 bg-slate-50 text-[14px] text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 text-left font-semibold">Customer</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Employee</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Call date &amp; time</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Duration</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Outcome</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Summary status</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {callHistory.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-3.5 font-medium">{entry.customerName}</td>
                    <td className="px-4 py-3.5 text-[14px]">
                      {entry.employeeName}
                      <span className="block text-[12px] text-slate-400">{entry.employeeRole}</span>
                    </td>
                    <td className="px-4 py-3.5 text-[14px]">{formatDateTime(entry.startedAt)}</td>
                    <td className="px-4 py-3.5">
                      {Math.floor(entry.durationSeconds / 60)}:
                      {String(entry.durationSeconds % 60).padStart(2, '0')}
                    </td>
                    <td className="px-4 py-3.5">{entry.outcome}</td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[13px] font-medium text-emerald-800">
                        AI summary ready
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <Button variant="soft" className="text-[14px]" onClick={() => setPreview(entry)}>
                        Open summary
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <CallSummaryModal entry={preview} onClose={() => setPreview(null)} />
    </EmployeeWorkspaceShell>
  )
}