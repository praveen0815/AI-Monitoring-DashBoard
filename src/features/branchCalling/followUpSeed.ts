import { formatINR } from '../../lib/format'
import type { CollectionAccount } from '../../types'
import type { CallSummaryRecord, FollowUpTask } from './types'

export function seedFollowUpTasks(accounts: CollectionAccount[]): FollowUpTask[] {
  return accounts
    .filter((row) => ['Overdue', 'Pending', 'Partially Paid'].includes(row.status))
    .slice(0, 10)
    .map((row) => ({
      id: `FU-${row.customerId}`,
      customerId: row.customerId,
      customerName: row.customer,
      promisedAmount: formatINR(row.emiAmount),
      promisedDate: row.dueDate,
      followUpDate: row.dueDate,
      status: 'Open' as const,
    }))
}

export function followUpFromSummary(summary: CallSummaryRecord): FollowUpTask {
  return {
    id: `FU-${summary.customerId}-${Date.now()}`,
    customerId: summary.customerId,
    customerName: summary.customerName,
    promisedAmount: summary.promisedAmount,
    promisedDate: summary.promisedDate,
    followUpDate: summary.followUpDate,
    status: 'Open',
    notes: summary.recommendedAction,
  }
}