import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { collectionAccounts } from '../data/collections'
import { teamMembers } from '../data/team'
import { visibleCustomersForEmployee } from '../features/branchCalling/employeeAccess'
import { followUpFromSummary, seedFollowUpTasks } from '../features/branchCalling/followUpSeed'
import {
  buildAiSummary,
  buildConversation,
  canInitiateCall,
  createHistoryEntry,
  uniqueBranchCities,
} from '../features/branchCalling/logic'
import type {
  BranchEmployeeRole,
  CallHistoryEntry,
  CallPhase,
  CallSummaryRecord,
  EmployeeCallContext,
  FollowUpTask,
  FollowUpStatus,
} from '../features/branchCalling/types'
import type { CollectionAccount } from '../types'

const ROLES: BranchEmployeeRole[] = ['Collection Agent', 'Branch Manager', 'Branch Staff']
const agents = teamMembers.filter((member) => member.designation === 'Collection Agent')
const managers = teamMembers.filter((member) => member.designation === 'Branch Manager')
const branchOptions = uniqueBranchCities(collectionAccounts)

type EmployeeWorkspaceValue = {
  roles: typeof ROLES
  agents: typeof agents
  branchOptions: typeof branchOptions
  employeeRole: BranchEmployeeRole
  setEmployeeRole: (role: BranchEmployeeRole) => void
  agentId: string
  setAgentId: (id: string) => void
  branchCity: string
  setBranchCity: (city: string) => void
  employeeContext: EmployeeCallContext
  visibleCustomers: CollectionAccount[]
  callHistory: CallHistoryEntry[]
  followUps: FollowUpTask[]
  updateFollowUpStatus: (id: string, status: FollowUpStatus) => void
  callOpen: boolean
  activeCustomer: CollectionAccount | null
  phase: CallPhase
  duration: number
  summary: CallSummaryRecord | null
  conversation: ReturnType<typeof buildConversation>
  beginCall: (customer: CollectionAccount) => void
  endCall: () => void
  closeCallModal: () => void
  canCall: (customer: CollectionAccount) => ReturnType<typeof canInitiateCall>
}

const EmployeeWorkspaceContext = createContext<EmployeeWorkspaceValue | null>(null)

export function EmployeeWorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [employeeRole, setEmployeeRole] = useState<BranchEmployeeRole>('Collection Agent')
  const [agentId, setAgentId] = useState(agents[0]?.id ?? '')
  const [branchCity, setBranchCity] = useState(branchOptions[0] ?? 'Chennai')
  const [callHistory, setCallHistory] = useState<CallHistoryEntry[]>([])
  const [followUps, setFollowUps] = useState<FollowUpTask[]>(() => seedFollowUpTasks(collectionAccounts))

  const [callOpen, setCallOpen] = useState(false)
  const [activeCustomer, setActiveCustomer] = useState<CollectionAccount | null>(null)
  const [phase, setPhase] = useState<CallPhase>('initiating')
  const [duration, setDuration] = useState(0)
  const [summary, setSummary] = useState<CallSummaryRecord | null>(null)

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

  const visibleCustomers = useMemo(
    () => visibleCustomersForEmployee(employeeContext, collectionAccounts),
    [employeeContext],
  )

  const conversation = useMemo(() => {
    if (!activeCustomer) return []
    return buildConversation(activeCustomer, employeeContext)
  }, [activeCustomer, employeeContext])

  const clearTimers = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    if (ringRef.current) window.clearTimeout(ringRef.current)
    if (connectRef.current) window.clearTimeout(connectRef.current)
    timerRef.current = null
    ringRef.current = null
    connectRef.current = null
  }, [])

  useEffect(() => () => clearTimers(), [clearTimers])

  const beginCall = useCallback(
    (customer: CollectionAccount) => {
      if (!canInitiateCall(employeeContext, customer).allowed) return
      clearTimers()
      setActiveCustomer(customer)
      setSummary(null)
      setPhase('initiating')
      setDuration(0)
      setCallOpen(true)
      ringRef.current = window.setTimeout(() => setPhase('ringing'), 900)
      connectRef.current = window.setTimeout(() => {
        setPhase('connected')
        timerRef.current = window.setInterval(() => setDuration((value) => value + 1), 1000)
      }, 2400)
    },
    [clearTimers, employeeContext],
  )

  const endCall = useCallback(() => {
    if (!activeCustomer) return
    clearTimers()
    setPhase('completed')
    const aiSummary = buildAiSummary(activeCustomer, employeeContext, duration)
    setSummary(aiSummary)
    setCallHistory((current) => [
      createHistoryEntry(activeCustomer, employeeContext, aiSummary, duration),
      ...current,
    ])
    setFollowUps((current) => {
      const next = followUpFromSummary(aiSummary)
      const withoutDup = current.filter((item) => item.customerId !== next.customerId)
      return [next, ...withoutDup]
    })
    window.setTimeout(() => setPhase('summary'), 400)
  }, [activeCustomer, clearTimers, duration, employeeContext])

  const closeCallModal = useCallback(() => {
    clearTimers()
    setCallOpen(false)
    setActiveCustomer(null)
    setPhase('initiating')
    setDuration(0)
    setSummary(null)
  }, [clearTimers])

  const updateFollowUpStatus = useCallback((id: string, status: FollowUpStatus) => {
    setFollowUps((current) => current.map((item) => (item.id === id ? { ...item, status } : item)))
  }, [])

  const value: EmployeeWorkspaceValue = {
    roles: ROLES,
    agents,
    branchOptions,
    employeeRole,
    setEmployeeRole,
    agentId,
    setAgentId,
    branchCity,
    setBranchCity,
    employeeContext,
    visibleCustomers,
    callHistory,
    followUps,
    updateFollowUpStatus,
    callOpen,
    activeCustomer,
    phase,
    duration,
    summary,
    conversation,
    beginCall,
    endCall,
    closeCallModal,
    canCall: (customer) => canInitiateCall(employeeContext, customer),
  }

  return <EmployeeWorkspaceContext.Provider value={value}>{children}</EmployeeWorkspaceContext.Provider>
}

export function useEmployeeWorkspace() {
  const value = useContext(EmployeeWorkspaceContext)
  if (!value) throw new Error('useEmployeeWorkspace must be used within EmployeeWorkspaceProvider')
  return value
}