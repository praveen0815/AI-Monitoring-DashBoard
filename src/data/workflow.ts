import type { OrgRole, OrgTask, WorkflowActivity } from '../types'

export const orgRoles: {
  role: OrgRole
  title: string
  people: string
  accent: 'blue' | 'cyan' | 'purple' | 'green'
  duties: string[]
}[] = [
  {
    role: 'Chairman / MD / CTO',
    title: 'Executive leadership',
    people: 'Chairman · MD · CTO',
    accent: 'blue',
    duties: [
      'View overall performance.',
      'Check branch and team status.',
      'Take key decisions and assign goals.',
    ],
  },
  {
    role: 'Branch Manager',
    title: 'Branch command',
    people: '12 branch managers',
    accent: 'cyan',
    duties: [
      'Monitor branch performance.',
      'Review staff and agent work.',
      'Track collections and loan pipeline.',
    ],
  },
  {
    role: 'Staff',
    title: 'Operations & credit',
    people: 'Credit officers · ops staff',
    accent: 'purple',
    duties: [
      'Manage loan processing.',
      'Update customer data.',
      'Coordinate with agents.',
    ],
  },
  {
    role: 'Collection Agent',
    title: 'Field recovery',
    people: '48 collection agents',
    accent: 'green',
    duties: [
      'Collect payments.',
      'Update call outcomes.',
      'Track pending customers.',
    ],
  },
]

export const orgTasksSeed: OrgTask[] = [
  {
    id: 'TSK-2401',
    title: 'Set November recovery goal for Coimbatore',
    assignee: 'Chairman',
    role: 'Chairman / MD / CTO',
    priority: 'High',
    dueDate: '2026-11-25',
    status: 'In Progress',
  },
  {
    id: 'TSK-2402',
    title: 'Review Salem PAR 30 and staff coverage',
    assignee: 'Vignesh Kumar',
    role: 'Branch Manager',
    priority: 'High',
    dueDate: '2026-11-24',
    status: 'Overdue',
  },
  {
    id: 'TSK-2403',
    title: 'Complete KYC pack for APP-90140',
    assignee: 'Bhuvana S',
    role: 'Staff',
    priority: 'Medium',
    dueDate: '2026-11-26',
    status: 'In Progress',
  },
  {
    id: 'TSK-2404',
    title: 'Collect overdue EMI · CUS-10034',
    assignee: 'Ananya Gowda',
    role: 'Collection Agent',
    priority: 'High',
    dueDate: '2026-11-24',
    status: 'In Progress',
  },
  {
    id: 'TSK-2405',
    title: 'Publish weekly branch scorecard',
    assignee: 'Lakshmi Narayanan',
    role: 'Branch Manager',
    priority: 'Medium',
    dueDate: '2026-11-27',
    status: 'Not Started',
  },
  {
    id: 'TSK-2406',
    title: 'Update customer mobile for CUS-10160',
    assignee: 'Karthik R',
    role: 'Staff',
    priority: 'Low',
    dueDate: '2026-11-28',
    status: 'Not Started',
  },
  {
    id: 'TSK-2407',
    title: 'Log PTP outcome for Meera Iyer',
    assignee: 'Priya Suresh',
    role: 'Collection Agent',
    priority: 'Medium',
    dueDate: '2026-11-24',
    status: 'Completed',
  },
  {
    id: 'TSK-2408',
    title: 'Assign Q4 collection target to all BMs',
    assignee: 'MD',
    role: 'Chairman / MD / CTO',
    priority: 'High',
    dueDate: '2026-11-30',
    status: 'Not Started',
  },
]

export const workflowLoop = [
  { step: 'Observe', detail: 'Dashboards stream branch, collection and pipeline signals.' },
  { step: 'Assign', detail: 'Chairman and managers create goals and tasks down the chain.' },
  { step: 'Execute', detail: 'Staff process files; agents collect and update outcomes.' },
  { step: 'Review', detail: 'Leadership reads the same mock MIS and closes or reassigns work.' },
]

export const activitySeed: WorkflowActivity[] = [
  { id: 'ACT-01', at: '2026-11-24T11:40:00', text: 'Priya Suresh marked TSK-2407 Completed after a UPI receipt (demo).' },
  { id: 'ACT-02', at: '2026-11-24T10:15:00', text: 'Chairman opened Insights Agent and flagged Coimbatore pending book.' },
  { id: 'ACT-03', at: '2026-11-24T09:05:00', text: 'Vignesh Kumar task TSK-2402 slipped to Overdue.' },
  { id: 'ACT-04', at: '2026-11-23T18:20:00', text: 'Bhuvana S moved TSK-2403 to In Progress.' },
]
