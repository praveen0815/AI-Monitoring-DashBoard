export const executiveKpisByPeriod = {
  today: {
    branches: { value: '12', trend: '+1', hint: 'live network' },
    agents: { value: '48', trend: '+2', hint: 'on roster today' },
    loans: { value: '4,250', trend: '+120', hint: 'active group loans' },
    collected: { value: '₹32.8L', trend: '+18%', hint: 'vs yesterday' },
    pending: { value: '₹7.5L', trend: '-5%', hint: 'vs yesterday' },
  },
  week: {
    branches: { value: '12', trend: '+1', hint: 'live network' },
    agents: { value: '48', trend: '+2', hint: 'active this week' },
    loans: { value: '4,210', trend: '+86', hint: 'active group loans' },
    collected: { value: '₹1.42Cr', trend: '+11%', hint: 'vs last week' },
    pending: { value: '₹18.6L', trend: '-3%', hint: 'vs last week' },
  },
  mtd: {
    branches: { value: '12', trend: '+1', hint: 'live network' },
    agents: { value: '48', trend: '+2', hint: 'headcount MTD' },
    loans: { value: '4,250', trend: '+120', hint: 'active group loans' },
    collected: { value: '₹5.86Cr', trend: '+9%', hint: 'vs last month' },
    pending: { value: '₹42.1L', trend: '-4%', hint: 'vs last month' },
  },
  qtd: {
    branches: { value: '12', trend: '+1', hint: 'live network' },
    agents: { value: '46', trend: '+4', hint: 'quarter average' },
    loans: { value: '4,180', trend: '+310', hint: 'active group loans' },
    collected: { value: '₹16.4Cr', trend: '+7%', hint: 'vs last quarter' },
    pending: { value: '₹1.12Cr', trend: '-2%', hint: 'vs last quarter' },
  },
}

export const weeklyCollectionsByPeriod = {
  today: [
    { week: 'Week 1', collected: 26.4, target: 30 },
    { week: 'Week 2', collected: 29.1, target: 30 },
    { week: 'Week 3', collected: 31.6, target: 32 },
    { week: 'Week 4', collected: 32.8, target: 32 },
  ],
  week: [
    { week: 'Week 1', collected: 24.8, target: 28 },
    { week: 'Week 2', collected: 27.4, target: 28 },
    { week: 'Week 3', collected: 28.9, target: 30 },
    { week: 'Week 4', collected: 31.2, target: 30 },
  ],
  mtd: [
    { week: 'Week 1', collected: 28.4, target: 30 },
    { week: 'Week 2', collected: 31.2, target: 30 },
    { week: 'Week 3', collected: 29.8, target: 32 },
    { week: 'Week 4', collected: 32.8, target: 32 },
  ],
  qtd: [
    { week: 'Week 1', collected: 118, target: 120 },
    { week: 'Week 2', collected: 124, target: 122 },
    { week: 'Week 3', collected: 121, target: 124 },
    { week: 'Week 4', collected: 129, target: 126 },
  ],
}

export const pendingTasks = [
  { id: 'collections', label: 'Collections Pending', count: 72, accent: 'orange' as const, to: '/collections' },
  { id: 'approvals', label: 'Loan Approvals Pending', count: 38, accent: 'blue' as const, to: '/loans' },
  { id: 'followups', label: 'Follow-ups Pending', count: 120, accent: 'purple' as const, to: '/collections' },
  { id: 'reports', label: 'Agent Reports Pending', count: 15, accent: 'cyan' as const, to: '/team' },
]

export const branchSummary = [
  {
    id: 'CHN',
    name: 'Chennai',
    collectionsToday: '₹12.4L',
    pendingAmount: '₹2.1L',
    teamStatus: 'On track',
    agents: 16,
  },
  {
    id: 'BLR',
    name: 'Bangalore',
    collectionsToday: '₹9.8L',
    pendingAmount: '₹1.8L',
    teamStatus: 'On track',
    agents: 14,
  },
  {
    id: 'CBE',
    name: 'Coimbatore',
    collectionsToday: '₹6.2L',
    pendingAmount: '₹2.4L',
    teamStatus: 'Watch',
    agents: 10,
  },
  {
    id: 'TRY',
    name: 'Trichy',
    collectionsToday: '₹4.4L',
    pendingAmount: '₹1.2L',
    teamStatus: 'On track',
    agents: 8,
  },
]

export const collectionTrend = [
  { month: 'Jun', collected: 148, target: 155, disbursed: 112 },
  { month: 'Jul', collected: 156, target: 158, disbursed: 121 },
  { month: 'Aug', collected: 149, target: 160, disbursed: 118 },
  { month: 'Sep', collected: 168, target: 165, disbursed: 132 },
  { month: 'Oct', collected: 174, target: 170, disbursed: 138 },
  { month: 'Nov', collected: 186, target: 172, disbursed: 143 },
]

export const portfolioMix = [
  { name: 'Personal Loan', value: 32, color: '#1d6fe9' },
  { name: 'Gold Loan', value: 24, color: '#06b6d4' },
  { name: 'MSME Working Capital', value: 18, color: '#7c5cfc' },
  { name: 'Two-Wheeler', value: 12, color: '#10b981' },
  { name: 'Affordable Housing', value: 9, color: '#f59e0b' },
  { name: 'Education Loan', value: 5, color: '#f43f5e' },
]

export const dpdAging = [
  { bucket: 'Current', amount: 2148, accounts: 98640 },
  { bucket: '1-30', amount: 286, accounts: 14210 },
  { bucket: '31-60', amount: 164, accounts: 6120 },
  { bucket: '61-90', amount: 98, accounts: 3280 },
  { bucket: '90+', amount: 151, accounts: 2430 },
]

export const recentRecoveries = [
  {
    id: 'REC-88421',
    customer: 'Meera Iyer',
    branch: 'Andheri West',
    amount: 4_85_000,
    channel: 'AI voice',
    status: 'Settled',
    time: '12 min ago',
  },
  {
    id: 'REC-88418',
    customer: 'Rohit Malhotra',
    branch: 'Connaught Place',
    amount: 2_40_000,
    channel: 'Field visit',
    status: 'Partial',
    time: '28 min ago',
  },
  {
    id: 'REC-88411',
    customer: 'Sana Qureshi',
    branch: 'Banjara Hills',
    amount: 6_10_000,
    channel: 'WhatsApp PTP',
    status: 'Settled',
    time: '41 min ago',
  },
  {
    id: 'REC-88402',
    customer: 'Arjun Nair',
    branch: 'Koramangala',
    amount: 1_75_000,
    channel: 'Agent call',
    status: 'Settled',
    time: '1 hr ago',
  },
  {
    id: 'REC-88391',
    customer: 'Kavita Joshi',
    branch: 'T Nagar',
    amount: 3_20_000,
    channel: 'AI voice',
    status: 'Broken PTP',
    time: '2 hr ago',
  },
]

export const aiInsights = [
  {
    id: 'ins-1',
    title: 'Hyderabad DPD 31-60 is accelerating',
    body: 'Banjara Hills has 38 accounts rolling from 1-30 into 31-60 this week. A 2-day AI reminder burst can protect ₹1.8 Cr.',
    tone: 'warning' as const,
  },
  {
    id: 'ins-2',
    title: 'Gold loan recoveries beating target',
    body: 'West region gold book is 11% ahead of plan. Shift 4 overflow agents from two-wheeler to gold PTP follow-up.',
    tone: 'success' as const,
  },
  {
    id: 'ins-3',
    title: 'High-intent PTP window tonight',
    body: '1,246 customers historically pay between 7–9 PM. Queue is staged in Workflow “Evening recovery pulse”.',
    tone: 'info' as const,
  },
]
