export const reportKpis = {
  today: {
    collections: '₹32.8L',
    disbursements: '₹18.4L',
    efficiency: '91.2%',
    outstanding: '₹7.5L',
  },
  week: {
    collections: '₹1.42Cr',
    disbursements: '₹96.0L',
    efficiency: '88.6%',
    outstanding: '₹18.6L',
  },
  mtd: {
    collections: '₹5.86Cr',
    disbursements: '₹4.28Cr',
    efficiency: '87.4%',
    outstanding: '₹42.1L',
  },
  qtd: {
    collections: '₹16.4Cr',
    disbursements: '₹12.1Cr',
    efficiency: '86.1%',
    outstanding: '₹1.12Cr',
  },
}

export const reportCategories = [
  {
    id: 'daily',
    name: 'Daily Collection Report',
    cadence: 'Generated every evening',
    owner: 'Collections COE',
    summary: 'Receipts, pending EMI and overdue customers for the selected day.',
  },
  {
    id: 'monthly',
    name: 'Monthly Collection Report',
    cadence: 'Month-end MIS',
    owner: 'Finance',
    summary: 'MTD collections against target, product mix and recovery rate.',
  },
  {
    id: 'branch',
    name: 'Branch Performance Report',
    cadence: 'Weekly scorecard',
    owner: 'COO office',
    summary: 'Branch collections, pending book and team status.',
  },
  {
    id: 'agent',
    name: 'Agent Performance Report',
    cadence: 'Daily productivity',
    owner: 'Collections COE',
    summary: 'Assigned vs completed tasks and collection amount by officer.',
  },
  {
    id: 'disbursement',
    name: 'Loan Disbursement Report',
    cadence: 'Credit ops pack',
    owner: 'Credit',
    summary: 'Sanctioned vs disbursed files and amount by product.',
  },
  {
    id: 'overdue',
    name: 'Overdue Loan Report',
    cadence: 'Risk watchlist',
    owner: 'Risk',
    summary: 'Past-due accounts, DPD buckets and assigned collectors.',
  },
]

export const monthlyCollections = [
  { month: 'Jun', collected: 148, target: 155, disbursed: 112 },
  { month: 'Jul', collected: 156, target: 158, disbursed: 121 },
  { month: 'Aug', collected: 149, target: 160, disbursed: 118 },
  { month: 'Sep', collected: 168, target: 165, disbursed: 132 },
  { month: 'Oct', collected: 174, target: 170, disbursed: 138 },
  { month: 'Nov', collected: 186, target: 172, disbursed: 143 },
]

export const branchCollections = [
  { branch: 'Chennai', collected: 124, target: 118 },
  { branch: 'Bangalore', collected: 98, target: 96 },
  { branch: 'Coimbatore', collected: 62, target: 78 },
  { branch: 'Trichy', collected: 44, target: 42 },
  { branch: 'Madurai', collected: 51, target: 50 },
  { branch: 'Salem', collected: 38, target: 46 },
  { branch: 'Erode', collected: 36, target: 36 },
  { branch: 'Tiruppur', collected: 32, target: 32 },
]

export const paymentStatusMix = [
  { name: 'Paid', value: 62, color: '#10b981' },
  { name: 'Pending', value: 18, color: '#f59e0b' },
  { name: 'Overdue', value: 12, color: '#f43f5e' },
  { name: 'Partially Paid', value: 8, color: '#7c5cfc' },
]

export const weeklyTarget = [
  { week: 'Week 1', collected: 28.4, target: 30 },
  { week: 'Week 2', collected: 31.2, target: 30 },
  { week: 'Week 3', collected: 29.8, target: 32 },
  { week: 'Week 4', collected: 32.8, target: 32 },
]

export const reportDetailRows: Record<string, { label: string; value: string; note: string }[]> = {
  daily: [
    { label: 'Chennai', value: '₹12.4L', note: '386 receipts network-wide' },
    { label: 'Bangalore', value: '₹9.8L', note: 'On plan' },
    { label: 'Coimbatore', value: '₹6.2L', note: 'Below target' },
    { label: 'Trichy', value: '₹4.4L', note: 'On plan' },
  ],
  monthly: [
    { label: 'Collections MTD', value: '₹5.86Cr', note: '+9% vs last month' },
    { label: 'Target', value: '₹5.40Cr', note: 'Achieved' },
    { label: 'Efficiency', value: '87.4%', note: 'Rolling 30 days' },
  ],
  branch: [
    { label: 'Active branches', value: '10', note: 'of 12' },
    { label: 'Needs attention', value: '2', note: 'Coimbatore, Salem' },
    { label: 'Best score', value: 'Chennai 94', note: 'Anna Nagar' },
  ],
  agent: [
    { label: 'Priya Suresh', value: '₹86.4L', note: 'Score 94 · Chennai' },
    { label: 'Ananya Gowda', value: '₹74.2L', note: 'Score 91 · Bangalore' },
    { label: 'Ganesh P', value: '₹61.8L', note: 'Score 89 · Madurai' },
  ],
  disbursement: [
    { label: 'Files disbursed', value: '38', note: 'this month' },
    { label: 'Amount', value: '₹4.28Cr', note: 'vs ₹4.10Cr plan' },
    { label: 'Gold loan', value: '₹1.12Cr', note: 'fastest TAT' },
  ],
  overdue: [
    { label: 'Overdue customers', value: '124', note: 'demo workbench' },
    { label: 'Pending EMI', value: '₹7.5L', note: 'as of today' },
    { label: 'Highest pending', value: 'Coimbatore ₹2.4L', note: 'Needs Attention' },
  ],
}

export const reportBranches = [
  'Chennai',
  'Bangalore',
  'Coimbatore',
  'Trichy',
  'Madurai',
  'Salem',
  'Erode',
  'Tiruppur',
]
