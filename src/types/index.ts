export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'purple'

export type Region = 'West' | 'North' | 'South' | 'East' | 'Central'

export type LoanProduct =
  | 'Personal Loan'
  | 'Gold Loan'
  | 'Two-Wheeler'
  | 'MSME Working Capital'
  | 'Affordable Housing'
  | 'Education Loan'

export type DpdBucket = 'Current' | '1-30' | '31-60' | '61-90' | '90+'

export type CollectionStatus = 'Paid' | 'Pending' | 'Overdue' | 'Partially Paid'

export type LoanStage =
  | 'Application Submitted'
  | 'Document Verification'
  | 'Under Review'
  | 'Approved'
  | 'Disbursed'
  | 'Rejected'

export type WorkflowStatus = 'Active' | 'Paused' | 'Draft'

export type OrgRole = 'Chairman / MD / CTO' | 'Branch Manager' | 'Staff' | 'Collection Agent'
export type OrgTaskStatus = 'Not Started' | 'In Progress' | 'Completed' | 'Overdue'
export type TaskPriority = 'High' | 'Medium' | 'Low'

export interface OrgTask {
  id: string
  title: string
  assignee: string
  role: OrgRole
  priority: TaskPriority
  dueDate: string
  status: OrgTaskStatus
}

export interface WorkflowActivity {
  id: string
  at: string
  text: string
}

export type NotificationKind =
  | 'Collection Alerts'
  | 'Pending Loan Approvals'
  | 'Agent Task Updates'
  | 'Branch Performance Alerts'
  | 'System Notifications'

export type BranchStatus = 'Active' | 'Needs Attention' | 'Inactive'
export type BranchLocation = 'Tamil Nadu' | 'Karnataka'

export interface BranchStaffMember {
  id: string
  name: string
  role: string
  shift: 'On duty' | 'Field' | 'Leave'
}

export interface Branch {
  id: string
  name: string
  city: string
  location: BranchLocation
  address: string
  phone: string
  openedOn: string
  manager: string
  managerPhone: string
  managerEmail: string
  managerTenure: string
  staffCount: number
  staff: BranchStaffMember[]
  collectionToday: number
  pendingCollection: number
  performance: number
  status: BranchStatus
  groupLoans: number
  monthly: { month: string; collected: number; target: number }[]
  pendingTasks: { label: string; count: number }[]
}

export interface PaymentEvent {
  id: string
  date: string
  amount: number
  mode: 'UPI' | 'Cash' | 'NACH' | 'NEFT'
  note: string
}

export interface CollectionAccount {
  customerId: string
  customer: string
  mobile: string
  branch: string
  loanId: string
  product: LoanProduct
  emiAmount: number
  dueDate: string
  outstanding: number
  agent: string
  status: CollectionStatus
  history: PaymentEvent[]
}

export interface LoanDocument {
  name: string
  status: 'Pending' | 'Received' | 'Verified'
}

export interface LoanTimelineEvent {
  stage: LoanStage
  at: string
  note: string
}

export interface LoanApplication {
  id: string
  applicant: string
  mobile: string
  product: LoanProduct
  amount: number
  tenureMonths: number
  stage: LoanStage
  score: number
  officer: string
  branch: string
  submittedOn: string
  purpose: string
  documents: LoanDocument[]
  timeline: LoanTimelineEvent[]
}

export type EmployeeStatus = 'Active' | 'On Leave' | 'Inactive'
export type Designation =
  | 'Collection Agent'
  | 'Branch Manager'
  | 'Field Executive'
  | 'Credit Officer'

export interface EmployeeTask {
  id: string
  title: string
  status: 'Open' | 'In progress' | 'Done'
}

export interface TeamMember {
  id: string
  name: string
  designation: Designation
  branch: string
  assignedTasks: number
  completedTasks: number
  collected: number
  score: number
  status: EmployeeStatus
  phone: string
  email: string
  joinedOn: string
  tasks: EmployeeTask[]
}

export interface WorkflowItem {
  id: string
  name: string
  description: string
  owner: string
  status: WorkflowStatus
  triggers: number
  lastRun: string
  steps: string[]
  category: 'Collections' | 'Credit' | 'Ops' | 'Risk'
}

export interface AppNotification {
  id: string
  title: string
  description: string
  kind: NotificationKind
  time: string
  read: boolean
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  time: string
}
