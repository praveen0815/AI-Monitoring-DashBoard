import { useMemo, useState } from 'react'
import { EmployeeWorkspaceShell } from '../../components/employee/EmployeeWorkspaceShell'
import { Badge, statusTone } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Drawer } from '../../components/ui/Drawer'
import { SearchInput } from '../../components/ui/SearchInput'
import { Select } from '../../components/ui/Select'
import { useEmployeeWorkspace } from '../../context/EmployeeWorkspaceContext'
import { overdueLabel } from '../../features/branchCalling/types'
import { formatINR } from '../../lib/format'
import type { CollectionAccount, CollectionStatus } from '../../types'
import { PhoneCall } from 'lucide-react'

export function EmployeeCustomers() {
  const { visibleCustomers, beginCall, canCall } = useEmployeeWorkspace()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | CollectionStatus>('all')
  const [selected, setSelected] = useState<CollectionAccount | null>(null)

  const rows = useMemo(() => {
    return visibleCustomers.filter((row) => {
      const haystack = `${row.customerId} ${row.customer} ${row.mobile}`.toLowerCase()
      return haystack.includes(query.toLowerCase()) && (statusFilter === 'all' || row.status === statusFilter)
    })
  }, [query, statusFilter, visibleCustomers])

  return (
    <EmployeeWorkspaceShell
      title="My Customers"
      subtitle="Search and filter your book, open customer details, and use Trigger Call for authorized accounts."
    >
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search customers"
          className="w-full text-[15px] md:w-72 [&_input]:text-[15px]"
        />
        <Select
          className="text-[15px]"
          value={statusFilter}
          onChange={(value) => setStatusFilter(value as 'all' | CollectionStatus)}
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'Overdue', label: 'Overdue' },
            { value: 'Pending', label: 'Pending' },
            { value: 'Partially Paid', label: 'Partially paid' },
            { value: 'Paid', label: 'Paid' },
          ]}
        />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-[15px]">
            <thead className="border-b border-slate-100 bg-slate-50 text-[14px] text-slate-500">
              <tr>
                <th className="px-4 py-3.5 text-left font-semibold">Customer name</th>
                <th className="px-4 py-3.5 text-left font-semibold">Customer ID</th>
                <th className="px-4 py-3.5 text-left font-semibold">Phone number</th>
                <th className="px-4 py-3.5 text-left font-semibold">Branch</th>
                <th className="px-4 py-3.5 text-left font-semibold">Outstanding EMI</th>
                <th className="px-4 py-3.5 text-left font-semibold">Overdue amount</th>
                <th className="px-4 py-3.5 text-left font-semibold">Payment status</th>
                <th className="px-4 py-3.5 text-left font-semibold">Assigned employee</th>
                <th className="px-4 py-3.5 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.customerId} className="hover:bg-slate-50/80">
                  <td className="px-4 py-4 font-semibold text-slate-900">{row.customer}</td>
                  <td className="px-4 py-4 text-[14px] text-slate-600">{row.customerId}</td>
                  <td className="px-4 py-4 text-[14px]">{row.mobile}</td>
                  <td className="px-4 py-4">{row.branch}</td>
                  <td className="px-4 py-4 font-semibold">{formatINR(row.emiAmount)}</td>
                  <td className="px-4 py-4 font-semibold text-rose-700">
                    {row.status === 'Overdue' || row.status === 'Partially Paid' ? formatINR(row.emiAmount) : '—'}
                  </td>
                  <td className="px-4 py-4">
                    <Badge tone={statusTone(row.status)} className="text-[13px]">
                      {overdueLabel(row.status)}
                    </Badge>
                  </td>
                  <td className="px-4 py-4 text-[14px]">{row.agent}</td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-2">
                      <Button variant="soft" className="text-[14px]" onClick={() => setSelected(row)}>
                        Details
                      </Button>
                      <Button
                        className="text-[14px]"
                        disabled={!canCall(row).allowed}
                        title={canCall(row).allowed ? undefined : canCall(row).reason}
                        onClick={() => beginCall(row)}
                      >
                        <PhoneCall size={16} />
                        Trigger Call
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Drawer
        open={Boolean(selected)}
        title={selected?.customer ?? 'Customer'}
        subtitle={selected ? `${selected.customerId} · ${selected.loanId}` : undefined}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <div className="space-y-3 text-[15px]">
            <p>
              <span className="font-semibold">Phone:</span> {selected.mobile}
            </p>
            <p>
              <span className="font-semibold">Branch:</span> {selected.branch}
            </p>
            <p>
              <span className="font-semibold">Product:</span> {selected.product}
            </p>
            <p>
              <span className="font-semibold">Outstanding:</span> {formatINR(selected.outstanding)}
            </p>
            <p>
              <span className="font-semibold">Due date:</span> {selected.dueDate}
            </p>
            <p>
              <span className="font-semibold">Collection agent:</span> {selected.agent}
            </p>
          </div>
        ) : null}
      </Drawer>
    </EmployeeWorkspaceShell>
  )
}