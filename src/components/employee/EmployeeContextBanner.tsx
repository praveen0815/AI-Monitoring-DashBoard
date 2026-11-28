import { UserCircle } from 'lucide-react'
import { useEmployeeWorkspace } from '../../context/EmployeeWorkspaceContext'

export function EmployeeContextBanner() {
  const { employeeContext, employeeRole } = useEmployeeWorkspace()

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-cyan-100 bg-cyan-50/60 px-4 py-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-sm">
        <UserCircle size={24} />
      </div>
      <div>
        <p className="text-[13px] font-semibold uppercase tracking-wide text-cyan-800">Employee workspace session</p>
        <p className="mt-0.5 text-[17px] font-semibold text-slate-900">{employeeContext.displayName}</p>
        <p className="text-[14px] text-slate-600">
          {employeeRole} · {employeeContext.branchCity} branch
        </p>
      </div>
    </div>
  )
}