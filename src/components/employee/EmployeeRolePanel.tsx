import type { BranchEmployeeRole } from '../../features/branchCalling/types'
import { useEmployeeWorkspace } from '../../context/EmployeeWorkspaceContext'
import { Select } from '../ui/Select'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-[15px]">
      <span className="mb-1.5 block font-medium text-slate-700">{label}</span>
      {children}
    </label>
  )
}

export function EmployeeRolePanel({ className }: { className?: string }) {
  const {
    roles,
    agents,
    branchOptions,
    employeeRole,
    setEmployeeRole,
    agentId,
    setAgentId,
    branchCity,
    setBranchCity,
  } = useEmployeeWorkspace()

  return (
    <div className={className}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Employee role">
          <Select
            className="text-[15px]"
            value={employeeRole}
            onChange={(value) => setEmployeeRole(value as BranchEmployeeRole)}
            options={roles.map((role) => ({ value: role, label: role }))}
          />
        </Field>
        {employeeRole === 'Collection Agent' ? (
          <Field label="Signed-in agent">
            <Select
              className="text-[15px]"
              value={agentId}
              onChange={setAgentId}
              options={agents.map((agent) => ({
                value: agent.id,
                label: `${agent.name} · ${agent.branch}`,
              }))}
            />
          </Field>
        ) : (
          <Field label="Branch">
            <Select
              className="text-[15px]"
              value={branchCity}
              onChange={setBranchCity}
              options={branchOptions.map((city) => ({ value: city, label: city }))}
            />
          </Field>
        )}
      </div>
    </div>
  )
}