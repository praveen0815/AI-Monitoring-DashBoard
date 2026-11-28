import type { CollectionAccount, CollectionStatus } from '../../types'

export type BranchEmployeeRole = 'Collection Agent' | 'Branch Manager' | 'Branch Staff'

export type CallPhase = 'initiating' | 'ringing' | 'connected' | 'completed' | 'summary'

export interface EmployeeCallContext {
  role: BranchEmployeeRole
  displayName: string
  branchCity: string
}

export interface ConversationLine {
  speaker: 'employee' | 'customer'
  text: string
}

export interface CallSummaryRecord {
  customerId: string
  customerName: string
  callOutcome: string
  conversationSummary: string
  customerResponse: string
  delayReason: string
  promisedAmount: string
  promisedDate: string
  followUpDate: string
  recommendedAction: string
  pendingEmi: string
}

export interface CallHistoryEntry {
  id: string
  customerId: string
  customerName: string
  employeeRole: BranchEmployeeRole
  employeeName: string
  startedAt: string
  durationSeconds: number
  outcome: string
  summary: CallSummaryRecord
}

export type CallingCustomer = CollectionAccount

export function overdueLabel(status: CollectionStatus) {
  if (status === 'Overdue') return 'Overdue'
  if (status === 'Partially Paid') return 'Partially paid'
  if (status === 'Pending') return 'Due soon'
  return 'Current'
}

export type FollowUpStatus = 'Open' | 'Completed' | 'Rescheduled'

export interface FollowUpTask {
  id: string
  customerId: string
  customerName: string
  promisedAmount: string
  promisedDate: string
  followUpDate: string
  status: FollowUpStatus
  notes?: string
}