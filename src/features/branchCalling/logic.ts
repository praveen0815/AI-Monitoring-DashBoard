import { formatINR, formatDate } from '../../lib/format'
import type { CollectionAccount } from '../../types'
import type { CallHistoryEntry, CallSummaryRecord, ConversationLine, EmployeeCallContext } from './types'

export function uniqueBranchCities(accounts: CollectionAccount[]) {
  return [...new Set(accounts.map((row) => row.branch))].sort((a, b) => a.localeCompare(b))
}

export function canInitiateCall(
  context: EmployeeCallContext,
  customer: CollectionAccount,
): { allowed: boolean; reason?: string } {
  if (customer.status === 'Paid') {
    return { allowed: false, reason: 'This account is marked Paid. No recovery call is required.' }
  }

  if (context.role === 'Collection Agent') {
    if (customer.agent !== context.displayName) {
      return {
        allowed: false,
        reason: `Assigned to ${customer.agent}. Collection agents can only call their own customers.`,
      }
    }
    return { allowed: true }
  }

  if (context.role === 'Branch Manager') {
    if (customer.branch !== context.branchCity) {
      return {
        allowed: false,
        reason: `Customer belongs to ${customer.branch}. Managers can only call customers in ${context.branchCity}.`,
      }
    }
    return { allowed: true }
  }

  if (context.role === 'Branch Staff') {
    if (customer.branch !== context.branchCity) {
      return {
        allowed: false,
        reason: `Customer is serviced from ${customer.branch}. Switch branch context to match.`,
      }
    }
    if (!['Overdue', 'Pending', 'Partially Paid'].includes(customer.status)) {
      return { allowed: false, reason: 'Branch staff can follow up on pending, partial, or overdue EMI accounts only.' }
    }
    return { allowed: true }
  }

  return { allowed: false, reason: 'Unknown role.' }
}

export function buildConversation(
  customer: CollectionAccount,
  context: EmployeeCallContext,
): ConversationLine[] {
  const emi = formatINR(customer.emiAmount)
  const employee = context.displayName

  if (customer.customer === 'Rohit Shenoy' || customer.status === 'Overdue') {
    return [
      {
        speaker: 'employee',
        text: `Hello ${customer.customer.split(' ')[0]}, I'm ${employee} calling from InTalksAI regarding your pending EMI of ${emi}.`,
      },
      { speaker: 'customer', text: 'Yes, I understand. My salary was delayed this month.' },
      { speaker: 'employee', text: 'Could you confirm when you will be able to make the payment?' },
      { speaker: 'customer', text: 'I will make the payment by 28 November.' },
      { speaker: 'employee', text: 'Thank you. We will follow up if required.' },
    ]
  }

  return [
    {
      speaker: 'employee',
      text: `Good afternoon ${customer.customer}, this is ${employee} from InTalksAI ${customer.branch}.`,
    },
    {
      speaker: 'customer',
      text: `Yes, I'm aware of the ${emi} EMI on loan ${customer.loanId}.`,
    },
    {
      speaker: 'employee',
      text: 'Can you confirm if you will clear it before the due date?',
    },
    {
      speaker: 'customer',
      text: 'I will arrange the payment within this week.',
    },
    { speaker: 'employee', text: 'Noted. Thank you for confirming.' },
  ]
}

export function buildAiSummary(
  customer: CollectionAccount,
  context: EmployeeCallContext,
  _durationSeconds: number,
): CallSummaryRecord {
  const emi = formatINR(customer.emiAmount)
  const promisedDate = customer.status === 'Overdue' ? '28 November 2026' : formatDate(customer.dueDate)
  const followUp = customer.status === 'Overdue' ? '29 November 2026' : customer.dueDate

  return {
    customerId: customer.customerId,
    customerName: customer.customer,
    callOutcome: customer.status === 'Overdue' ? 'Payment Promised' : 'Commitment Received',
    conversationSummary: `${context.displayName} (${context.role}) contacted ${customer.customer} about EMI ${emi} on ${customer.loanId}. Customer acknowledged the dues and shared a payment timeline.`,
    customerResponse:
      customer.status === 'Overdue' ? 'Salary delayed; committed to clear shortly.' : 'Will pay before the due date.',
    delayReason: customer.status === 'Overdue' ? 'Salary delayed.' : 'Cash-flow timing this month.',
    promisedAmount: emi,
    promisedDate,
    followUpDate: followUp,
    recommendedAction:
      customer.status === 'Overdue'
        ? `Follow up on ${followUp} if payment is not received.`
        : `Send SMS reminder on ${formatDate(customer.dueDate)} if no receipt is posted.`,
    pendingEmi: emi,
  }
}

export function createHistoryEntry(
  customer: CollectionAccount,
  context: EmployeeCallContext,
  summary: CallSummaryRecord,
  durationSeconds: number,
): CallHistoryEntry {
  return {
    id: `CALL-${Date.now()}`,
    customerId: customer.customerId,
    customerName: customer.customer,
    employeeRole: context.role,
    employeeName: context.displayName,
    startedAt: new Date().toISOString(),
    durationSeconds,
    outcome: summary.callOutcome,
    summary,
  }
}