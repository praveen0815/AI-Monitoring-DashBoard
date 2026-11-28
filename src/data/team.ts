import type { Designation, EmployeeStatus, EmployeeTask, TeamMember } from '../types'

function tasks(prefix: string, assigned: number, completed: number): EmployeeTask[] {
  const titles = [
    'Morning PTP follow-up',
    'Field visit – overdue book',
    'Update collection MIS',
    'Verify KYC pack',
    'Evening recovery calls',
    'Branch huddle notes',
  ]
  return titles.slice(0, Math.min(assigned, titles.length)).map((title, index) => ({
    id: `${prefix}-T${index + 1}`,
    title,
    status: index < completed ? 'Done' : index === completed ? 'In progress' : 'Open',
  }))
}

function employee(input: {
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
}): TeamMember {
  return {
    ...input,
    email: `${input.name.toLowerCase().replace(/\s+/g, '.')}@intalksai.com`,
    joinedOn: '2022-04-11',
    tasks: tasks(input.id, input.assignedTasks, input.completedTasks),
  }
}

export const teamMembers: TeamMember[] = [
  employee({ id: 'EMP-1001', name: 'Priya Suresh', designation: 'Collection Agent', branch: 'Chennai', assignedTasks: 18, completedTasks: 16, collected: 86_40_000, score: 94, status: 'Active', phone: '98400 11221' }),
  employee({ id: 'EMP-1002', name: 'Ananya Gowda', designation: 'Collection Agent', branch: 'Bangalore', assignedTasks: 16, completedTasks: 14, collected: 74_20_000, score: 91, status: 'Active', phone: '99001 44556' }),
  employee({ id: 'EMP-1003', name: 'Lakshmi Narayanan', designation: 'Branch Manager', branch: 'Chennai', assignedTasks: 12, completedTasks: 11, collected: 12_40_000, score: 96, status: 'Active', phone: '98400 11880' }),
  employee({ id: 'EMP-1004', name: 'Senthil N', designation: 'Collection Agent', branch: 'Coimbatore', assignedTasks: 15, completedTasks: 9, collected: 41_20_000, score: 72, status: 'Active', phone: '98422 77881' }),
  employee({ id: 'EMP-1005', name: 'Divya Rao', designation: 'Branch Manager', branch: 'Bangalore', assignedTasks: 11, completedTasks: 10, collected: 9_80_000, score: 93, status: 'Active', phone: '99001 22009' }),
  employee({ id: 'EMP-1006', name: 'Revathi D', designation: 'Collection Agent', branch: 'Trichy', assignedTasks: 14, completedTasks: 13, collected: 58_10_000, score: 88, status: 'Active', phone: '97891 33440' }),
  employee({ id: 'EMP-1007', name: 'Ganesh P', designation: 'Collection Agent', branch: 'Madurai', assignedTasks: 17, completedTasks: 15, collected: 61_80_000, score: 89, status: 'Active', phone: '98421 55670' }),
  employee({ id: 'EMP-1008', name: 'Vignesh Kumar', designation: 'Branch Manager', branch: 'Salem', assignedTasks: 10, completedTasks: 6, collected: 3_80_000, score: 68, status: 'Active', phone: '98944 22018' }),
  employee({ id: 'EMP-1009', name: 'Murali S', designation: 'Field Executive', branch: 'Erode', assignedTasks: 13, completedTasks: 11, collected: 36_40_000, score: 84, status: 'Active', phone: '98427 11990' }),
  employee({ id: 'EMP-1010', name: 'Shalini V', designation: 'Collection Agent', branch: 'Tiruppur', assignedTasks: 15, completedTasks: 12, collected: 49_60_000, score: 86, status: 'On Leave', phone: '97893 44112' }),
  employee({ id: 'EMP-1011', name: 'Sanjay V', designation: 'Collection Agent', branch: 'Vellore', assignedTasks: 12, completedTasks: 10, collected: 44_10_000, score: 83, status: 'Active', phone: '98943 66721' }),
  employee({ id: 'EMP-1012', name: 'Srinivas Kumar', designation: 'Branch Manager', branch: 'Coimbatore', assignedTasks: 12, completedTasks: 7, collected: 6_20_000, score: 71, status: 'Active', phone: '98422 11009' }),
  employee({ id: 'EMP-1013', name: 'Bhuvana S', designation: 'Credit Officer', branch: 'Thanjavur', assignedTasks: 9, completedTasks: 8, collected: 0, score: 90, status: 'Active', phone: '94435 22880' }),
  employee({ id: 'EMP-1014', name: 'Vikram J', designation: 'Collection Agent', branch: 'Hosur', assignedTasks: 14, completedTasks: 13, collected: 52_70_000, score: 87, status: 'Active', phone: '98402 33119' }),
  employee({ id: 'EMP-1015', name: 'Anitha C', designation: 'Field Executive', branch: 'Tuticorin', assignedTasks: 11, completedTasks: 8, collected: 28_90_000, score: 78, status: 'Active', phone: '98652 44108' }),
  employee({ id: 'EMP-1016', name: 'Nithya R', designation: 'Credit Officer', branch: 'Salem', assignedTasks: 8, completedTasks: 4, collected: 0, score: 74, status: 'Inactive', phone: '98944 11882' }),
]

export const monthlyCollectionComparison = [
  { month: 'Jun', current: 142, last: 128 },
  { month: 'Jul', current: 151, last: 134 },
  { month: 'Aug', current: 148, last: 141 },
  { month: 'Sep', current: 162, last: 146 },
  { month: 'Oct', current: 171, last: 152 },
  { month: 'Nov', current: 186, last: 160 },
]

export const teamBranches = [
  'Chennai',
  'Bangalore',
  'Coimbatore',
  'Trichy',
  'Madurai',
  'Salem',
  'Erode',
  'Tiruppur',
  'Vellore',
  'Thanjavur',
  'Hosur',
  'Tuticorin',
]
