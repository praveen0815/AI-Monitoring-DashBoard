import { PhoneCall, ShieldAlert } from 'lucide-react'
import { useEmployeeWorkspace } from '../../context/EmployeeWorkspaceContext'
import { overdueLabel } from '../../features/branchCalling/types'
import { formatINR } from '../../lib/format'
import type { CollectionAccount } from '../../types'
import { Badge, statusTone } from '../ui/Badge'
import { Button } from '../ui/Button'

export function CustomerCallTable({
  customers,
  showAgentColumn = true,
}: {
  customers: CollectionAccount[]
  showAgentColumn?: boolean
}) {
  const { beginCall, canCall } = useEmployeeWorkspace()

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-100">
      <table className="min-w-full text-left text-[15px]">
        <thead className="border-b border-slate-100 bg-slate-50/90 text-[14px] text-slate-500">
          <tr>
            <th className="px-4 py-3.5 font-semibold">Customer</th>
            <th className="px-4 py-3.5 font-semibold">Branch</th>
            <th className="px-4 py-3.5 font-semibold">Outstanding EMI</th>
            <th className="px-4 py-3.5 font-semibold">Status</th>
            {showAgentColumn ? <th className="px-4 py-3.5 font-semibold">Assigned agent</th> : null}
            <th className="px-4 py-3.5 font-semibold">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {customers.map((customer) => {
            const access = canCall(customer)
            return (
              <tr key={customer.customerId} className="hover:bg-slate-50/80">
                <td className="px-4 py-4">
                  <p className="font-semibold text-slate-900">{customer.customer}</p>
                  <p className="text-[13px] text-slate-500">
                    {customer.customerId} · {customer.mobile}
                  </p>
                </td>
                <td className="px-4 py-4">{customer.branch}</td>
                <td className="px-4 py-4 font-semibold text-amber-700">{formatINR(customer.emiAmount)}</td>
                <td className="px-4 py-4">
                  <Badge tone={statusTone(customer.status)} className="text-[13px]">
                    {overdueLabel(customer.status)}
                  </Badge>
                </td>
                {showAgentColumn ? (
                  <td className="px-4 py-4 text-[14px] text-slate-600">{customer.agent}</td>
                ) : null}
                <td className="px-4 py-4">
                  <div className="flex flex-col gap-1">
                    <Button
                      className="text-[15px]"
                      variant={access.allowed ? 'primary' : 'secondary'}
                      disabled={!access.allowed}
                      onClick={() => beginCall(customer)}
                    >
                      <PhoneCall size={17} />
                      Trigger Call
                    </Button>
                    {!access.allowed ? (
                      <span className="flex items-start gap-1 text-[12px] leading-4 text-amber-700">
                        <ShieldAlert size={14} className="mt-0.5 shrink-0" />
                        {access.reason}
                      </span>
                    ) : null}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}