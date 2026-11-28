import { CallSessionModal } from '../branch-calling/CallSessionModal'
import { useEmployeeWorkspace } from '../../context/EmployeeWorkspaceContext'
import { EmployeeContextBanner } from './EmployeeContextBanner'
import { EmployeeRolePanel } from './EmployeeRolePanel'

export function EmployeeWorkspaceShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: React.ReactNode
}) {
  const {
    employeeContext,
    callOpen,
    activeCustomer,
    phase,
    duration,
    conversation,
    summary,
    endCall,
    closeCallModal,
  } = useEmployeeWorkspace()

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-[30px] font-bold leading-tight tracking-tight text-slate-900">{title}</h1>
        <p className="mt-2 max-w-3xl text-[15px] leading-6 text-slate-500">{subtitle}</p>
      </div>

      <div className="mb-5 space-y-4">
        <EmployeeContextBanner />
        <EmployeeRolePanel />
      </div>

      {children}

      <CallSessionModal
        open={callOpen}
        customer={activeCustomer}
        context={employeeContext}
        phase={phase}
        durationSeconds={duration}
        conversation={conversation}
        summary={summary}
        onEndCall={endCall}
        onClose={closeCallModal}
      />
    </div>
  )
}