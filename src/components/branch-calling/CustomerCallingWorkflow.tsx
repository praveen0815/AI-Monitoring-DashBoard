import { FileText, Headphones, PhoneCall, ShieldAlert } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { collectionAccounts } from '../../data/collections'
import { teamMembers } from '../../data/team'
import {
  buildAiSummary,
  buildConversation,
  canInitiateCall,
  createHistoryEntry,
  uniqueBranchCities,
} from '../../features/branchCalling/logic'
import type {
  BranchEmployeeRole,
  CallHistoryEntry,
  CallPhase,
  CallSummaryRecord,
  EmployeeCallContext,
} from '../../features/branchCalling/types'
import { overdueLabel } from '../../features/branchCalling/types'
import { formatINR, formatDateTime } from '../../lib/format'
import type { CollectionAccount } from '../../types'
import { Badge, statusTone } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Modal } from '../ui/Modal'
import { SearchInput } from '../ui/SearchInput'
import { Select } from '../ui/Select'
import { CallSessionModal } from './CallSessionModal'

const ROLES: BranchEmployeeRole[] = ['Collection Agent', 'Branch Manager', 'Branch Staff']

const agents = teamMembers.filter((member) => member.designation === 'Collection Agent')
const managers = teamMembers.filter((member) => member.designation === 'Branch Manager')

export function CustomerCallingWorkflow() {
  const branchOptions = useMemo(() => uniqueBranchCities(collectionAccounts), [])

  const [employeeRole, setEmployeeRole] = useState<BranchEmployeeRole>('Collection Agent')
  const [agentId, setAgentId] = useState(agents[0]?.id ?? '')
  const [branchCity, setBranchCity] = useState(branchOptions[0] ?? 'Chennai')
  const [customerQuery, setCustomerQuery] = useState('')

  const [callOpen, setCallOpen] = useState(false)
  const [activeCustomer, setActiveCustomer] = useState<CollectionAccount | null>(null)
  const [phase, setPhase] = useState<CallPhase>('initiating')
  const [duration, setDuration] = useState(0)
  const [summary, setSummary] = useState<CallSummaryRecord | null>(null)
  const [history, setHistory] = useState<CallHistoryEntry[]>([])
  const [historyPreview, setHistoryPreview] = useState<CallHistoryEntry | null>(null)

  const timerRef = useRef<number | null>(null)
  const ringRef = useRef<number | null>(null)
  const connectRef = useRef<number | null>(null)

  const employeeContext = useMemo((): EmployeeCallContext => {
    if (employeeRole === 'Collection Agent') {
      const agent = agents.find((row) => row.id === agentId) ?? agents[0]
      return {
        role: employeeRole,
        displayName: agent?.name ?? 'Collection Agent',
        branchCity: agent?.branch ?? branchCity,
      }
    }
    if (employeeRole === 'Branch Manager') {
      const manager = managers.find((row) => row.branch === branchCity) ?? managers[0]
      return {
        role: employeeRole,
        displayName: manager?.name ?? 'Branch Manager',
        branchCity,
      }
    }
    return {
      role: employeeRole,
      displayName: `Branch Staff – ${branchCity}`,
      branchCity,
    }
  }, [agentId, branchCity, employeeRole])

  const conversation = useMemo(() => {
    if (!activeCustomer) return []
    return buildConversation(activeCustomer, employeeContext)
  }, [activeCustomer, employeeContext])

  const customers = useMemo(() => {
    const q = customerQuery.toLowerCase()
    return collectionAccounts.filter((row) => {
      const haystack = `${row.customerId} ${row.customer} ${row.mobile} ${row.branch} ${row.agent}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [customerQuery])

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
      if (ringRef.current) window.clearTimeout(ringRef.current)
      if (connectRef.current) window.clearTimeout(connectRef.current)
    }
  }, [])

  const beginCall = (customer: CollectionAccount) => {
    const access = canInitiateCall(employeeContext, customer)
    if (!access.allowed) return

    setActiveCustomer(customer)
    setSummary(null)
    setPhase('initiating')
    setDuration(0)
    setCallOpen(true)

    if (timerRef.current) window.clearInterval(timerRef.current)
    if (ringRef.current) window.clearTimeout(ringRef.current)
    if (connectRef.current) window.clearTimeout(connectRef.current)

    ringRef.current = window.setTimeout(() => setPhase('ringing'), 900)
    connectRef.current = window.setTimeout(() => {
      setPhase('connected')
      timerRef.current = window.setInterval(() => setDuration((value) => value + 1), 1000)
    }, 2400)
  }

  const endCall = () => {
    if (!activeCustomer) return
    if (timerRef.current) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    setPhase('completed')
    const aiSummary = buildAiSummary(activeCustomer, employeeContext, duration)
    setSummary(aiSummary)
    setHistory((current) => [createHistoryEntry(activeCustomer, employeeContext, aiSummary, duration), ...current])
    window.setTimeout(() => setPhase('summary'), 400)
  }

  const closeCallModal = () => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    setCallOpen(false)
    setActiveCustomer(null)
    setPhase('initiating')
    setDuration(0)
    setSummary(null)
  }

  return (
  <>
      <Card className="mb-5 border border-slate-200/80 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                <Headphones size={22} />
              </div>
              <div>
                <h2 className="font-display text-[19px] font-semibold text-slate-900">Customer calling workflow</h2>
                <p className="mt-0.5 text-[15px] text-slate-500">
                  Role-based demo calls with simulated conversation and AI-style summaries.
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-cyan-100 bg-cyan-50/50 px-4 py-3">
              <p className="text-[13px] font-semibold text-cyan-800">Active employee context</p>
              <p className="mt-1 text-[15px] font-semibold text-slate-900">{employeeContext.displayName}</p>
              <p className="text-[14px] text-slate-600">
                {employeeRole} · {employeeContext.branchCity} branch
              </p>
            </div>
          </div>

          <div className="flex w-full flex-col gap-3 lg:max-w-md">
            <Field label="Employee role">
              <Select
                className="text-[15px]"
                value={employeeRole}
                onChange={(value) => setEmployeeRole(value as BranchEmployeeRole)}
                options={ROLES.map((role) => ({ value: role, label: role }))}
              />
            </Field>
            {employeeRole === 'Collection Agent' ? (
              <Field label="Collection agent">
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

        <div className="mt-5">
          <SearchInput
            value={customerQuery}
            onChange={setCustomerQuery}
            placeholder="Search customers by name, ID or branch"
            className="w-full text-[15px] md:max-w-md [&_input]:text-[15px]"
          />
        </div>

        <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-100">
          <table className="min-w-full text-left text-[15px]">
            <thead className="border-b border-slate-100 bg-slate-50/90 text-[14px] tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3.5 font-semibold">Customer</th>
                <th className="px-4 py-3.5 font-semibold">Branch</th>
                <th className="px-4 py-3.5 font-semibold">Pending EMI</th>
                <th className="px-4 py-3.5 font-semibold">Status</th>
                <th className="px-4 py-3.5 font-semibold">Agent</th>
                <th className="px-4 py-3.5 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((customer) => {
                const access = canInitiateCall(employeeContext, customer)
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
                    <td className="px-4 py-4 text-[14px] text-slate-600">{customer.agent}</td>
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

        <section className="mt-6">
          <div className="mb-3 flex items-center gap-2">
            <FileText size={18} className="text-slate-500" />
            <h3 className="font-display text-[17px] font-semibold text-slate-900">Call history (session)</h3>
          </div>
          {history.length === 0 ? (
            <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-[15px] text-slate-500">
              Completed calls in this browser session will appear here.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-100">
              <table className="min-w-full text-[15px]">
                <thead className="bg-slate-50 text-[14px] text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Customer</th>
                    <th className="px-4 py-3 text-left font-semibold">Employee</th>
                    <th className="px-4 py-3 text-left font-semibold">When</th>
                    <th className="px-4 py-3 text-left font-semibold">Duration</th>
                    <th className="px-4 py-3 text-left font-semibold">Outcome</th>
                    <th className="px-4 py-3 text-left font-semibold">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-4 py-3 font-medium">{entry.customerName}</td>
                      <td className="px-4 py-3 text-[14px] text-slate-600">
                        {entry.employeeName}
                        <span className="block text-[12px] text-slate-400">{entry.employeeRole}</span>
                      </td>
                      <td className="px-4 py-3 text-[14px]">{formatDateTime(entry.startedAt)}</td>
                      <td className="px-4 py-3">{Math.floor(entry.durationSeconds / 60)}:{String(entry.durationSeconds % 60).padStart(2, '0')}</td>
                      <td className="px-4 py-3">{entry.outcome}</td>
                      <td className="px-4 py-3">
                        <Button variant="soft" className="text-[14px]" onClick={() => setHistoryPreview(entry)}>
                          View summary
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </Card>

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

      <Modal
        open={Boolean(historyPreview)}
        title="Call summary"
        onClose={() => setHistoryPreview(null)}
        footer={
          <Button className="text-[15px]" onClick={() => setHistoryPreview(null)}>
            Close
          </Button>
        }
      >
        {historyPreview ? (
          <div className="space-y-2 text-[15px] text-slate-700">
            <p>
              <span className="font-semibold text-slate-900">Customer:</span> {historyPreview.summary.customerName}
            </p>
            <p>
              <span className="font-semibold text-slate-900">Outcome:</span> {historyPreview.summary.callOutcome}
            </p>
            <p>
              <span className="font-semibold text-slate-900">Pending EMI:</span> {historyPreview.summary.pendingEmi}
            </p>
            <p>
              <span className="font-semibold text-slate-900">Commitment:</span> {historyPreview.summary.promisedAmount}{' '}
              by {historyPreview.summary.promisedDate}
            </p>
            <p>
              <span className="font-semibold text-slate-900">Follow-up:</span> {historyPreview.summary.followUpDate}
            </p>
            <p className="rounded-xl bg-violet-50 px-3 py-2 text-[14px] text-violet-900">
              {historyPreview.summary.recommendedAction}
            </p>
            <p className="text-[13px] text-slate-500">{historyPreview.summary.conversationSummary}</p>
            <p className="text-[12px] text-violet-700">AI-generated simulated summary</p>
          </div>
        ) : null}
      </Modal>
    </>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-[15px]">
      <span className="mb-1.5 block font-medium text-slate-700">{label}</span>
      {children}
    </label>
  )
}