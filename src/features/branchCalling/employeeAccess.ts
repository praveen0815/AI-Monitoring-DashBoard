import type { CollectionAccount } from '../../types'
import { canInitiateCall } from './logic'
import type { EmployeeCallContext } from './types'

export function visibleCustomersForEmployee(context: EmployeeCallContext, accounts: CollectionAccount[]) {
  if (context.role === 'Collection Agent') {
    return accounts.filter((row) => row.agent === context.displayName)
  }
  return accounts.filter((row) => row.branch === context.branchCity)
}

export function callableCustomersForEmployee(context: EmployeeCallContext, accounts: CollectionAccount[]) {
  return accounts.filter((row) => canInitiateCall(context, row).allowed)
}