import type { AppNotification, WorkflowItem } from '../types'

export const workflowsSeed: WorkflowItem[] = [
  {
    id: 'WF-01',
    name: 'Evening recovery pulse',
    description: 'AI voice + WhatsApp reminders for high-intent PTP customers between 7–9 PM.',
    owner: 'Collections COE',
    status: 'Active',
    triggers: 1246,
    lastRun: '2026-11-24T19:00:00',
    steps: ['Select DPD 1-30', 'Score intent', 'AI call', 'Log PTP', 'Escalate broken'],
    category: 'Collections',
  },
  {
    id: 'WF-02',
    name: 'DPD 30+ branch escalation',
    description: 'Routes aging accounts to branch managers when PAR 30 crosses the watch threshold.',
    owner: 'Risk ops',
    status: 'Active',
    triggers: 86,
    lastRun: '2026-11-24T08:00:00',
    steps: ['Detect roll-forward', 'Notify BM', 'Assign field visit', 'Update MIS'],
    category: 'Risk',
  },
  {
    id: 'WF-03',
    name: 'Sanction checklist',
    description: 'Credit pack completeness, KYC, and dual approval before sanction letter generation.',
    owner: 'Credit ops',
    status: 'Active',
    triggers: 61,
    lastRun: '2026-11-24T11:20:00',
    steps: ['KYC verify', 'Bureau pull', 'Policy check', 'Maker-checker', 'Issue letter'],
    category: 'Credit',
  },
  {
    id: 'WF-04',
    name: 'Disbursement verification',
    description: 'Validates bank account, e-mandate, and insurance before fund release.',
    owner: 'Ops control',
    status: 'Paused',
    triggers: 0,
    lastRun: '2026-11-21T16:10:00',
    steps: ['Penny drop', 'E-mandate', 'Insurance', 'Release'],
    category: 'Ops',
  },
  {
    id: 'WF-05',
    name: 'NPA early warning',
    description: 'Flags accounts likely to slip to 90+ using repayment behaviour and skip patterns.',
    owner: 'Risk analytics',
    status: 'Draft',
    triggers: 0,
    lastRun: '2026-11-18T10:00:00',
    steps: ['Score book', 'Create watchlist', 'Queue AI outreach', 'Field assignment'],
    category: 'Risk',
  },
]

export const notificationsSeed: AppNotification[] = [
  {
    id: 'NT-01',
    title: 'Salem overdue book still open',
    description: '₹1.12 L pending at Salem – Fairlands. Three PTP accounts missed the 11:00 AM cutoff.',
    kind: 'Collection Alerts',
    time: '2026-11-24T11:40:00',
    read: false,
  },
  {
    id: 'NT-02',
    title: 'Coimbatore evening pulse recommended',
    description: 'Coimbatore – RS Puram is 8% behind today’s collection plan. Field agents can close the gap after 6 PM.',
    kind: 'Collection Alerts',
    time: '2026-11-24T16:05:00',
    read: false,
  },
  {
    id: 'NT-03',
    title: 'KYC pack waiting on APP-90140',
    description: 'Bhuvana S flagged missing address proof. File stays in Document Verification until the pack is complete.',
    kind: 'Pending Loan Approvals',
    time: '2026-11-24T10:22:00',
    read: false,
  },
  {
    id: 'NT-04',
    title: 'Dual approval needed · APP-90118',
    description: '₹4.8 L MSME file at Madurai – KK Nagar is ready for maker-checker. Chairman/MD review is pending in this demo.',
    kind: 'Pending Loan Approvals',
    time: '2026-11-24T09:18:00',
    read: false,
  },
  {
    id: 'NT-05',
    title: 'Ananya Gowda updated call outcome',
    description: 'CUS-10034 logged as PTP ₹18,400 for tomorrow. Task TSK-2404 remains In Progress.',
    kind: 'Agent Task Updates',
    time: '2026-11-24T12:10:00',
    read: false,
  },
  {
    id: 'NT-06',
    title: 'Priya Suresh closed TSK-2407',
    description: 'UPI receipt captured for Meera Iyer. Agent scorecard for Chennai – Anna Nagar ticked up in mock MIS.',
    kind: 'Agent Task Updates',
    time: '2026-11-24T11:42:00',
    read: true,
  },
  {
    id: 'NT-07',
    title: 'Coimbatore marked Needs Attention',
    description: 'Branch performance dropped below the 85% watch line. Pending collections sit at ₹2.4 L.',
    kind: 'Branch Performance Alerts',
    time: '2026-11-24T08:45:00',
    read: false,
  },
  {
    id: 'NT-08',
    title: 'Salem PAR 30 crossed the threshold',
    description: 'Vignesh Kumar’s branch PAR 30 is above the weekly cap. Review staff coverage on the Workflow board.',
    kind: 'Branch Performance Alerts',
    time: '2026-11-24T08:12:00',
    read: false,
  },
  {
    id: 'NT-09',
    title: 'Daily MIS pack generated',
    description: 'Collections, pipeline and branch scorecards are ready in Reports. Figures are mock data only.',
    kind: 'System Notifications',
    time: '2026-11-24T09:00:00',
    read: true,
  },
  {
    id: 'NT-10',
    title: 'Demo tenant snapshot',
    description: 'GroupLoan NBFC is a frontend-only showcase. No live accounts, payments or authentication are connected.',
    kind: 'System Notifications',
    time: '2026-11-24T07:00:00',
    read: true,
  },
]

export const reportsCatalog = [
  {
    id: 'RP-01',
    name: 'Daily collections MIS',
    owner: 'Finance',
    cadence: 'Daily 9:00 AM',
    lastGenerated: '2026-11-24T09:00:00',
    format: 'XLSX',
  },
  {
    id: 'RP-02',
    name: 'PAR aging by branch',
    owner: 'Risk',
    cadence: 'Daily 8:00 AM',
    lastGenerated: '2026-11-24T08:00:00',
    format: 'PDF',
  },
  {
    id: 'RP-03',
    name: 'Branch scorecard',
    owner: 'COO office',
    cadence: 'Weekly Monday',
    lastGenerated: '2026-11-24T07:30:00',
    format: 'PPTX',
  },
  {
    id: 'RP-04',
    name: 'Agent productivity',
    owner: 'Collections COE',
    cadence: 'Daily 7:30 PM',
    lastGenerated: '2026-11-23T19:30:00',
    format: 'CSV',
  },
  {
    id: 'RP-05',
    name: 'Product profitability',
    owner: 'Finance',
    cadence: 'Monthly',
    lastGenerated: '2026-11-01T10:00:00',
    format: 'XLSX',
  },
  {
    id: 'RP-06',
    name: 'Vintage analysis',
    owner: 'Credit analytics',
    cadence: 'Monthly',
    lastGenerated: '2026-11-01T10:00:00',
    format: 'PDF',
  },
]

export const suggestedPrompts = [
  'Which branch is most at risk this week?',
  'Summarise broken PTPs over ₹1 L',
  'Draft an evening recovery plan for Hyderabad',
  'Show gold loan collection performance',
]

export const assistantReplies: Record<string, string> = {
  default:
    'I reviewed the November book using the demo ledger. Collections MTD is ₹186.4 Cr versus a ₹172 Cr target. Banjara Hills is the only branch in At risk, driven by DPD 31-60 roll-forwards. I can draft an evening AI outreach list, a branch briefing, or a PTP chase plan.',
  branch:
    'Banjara Hills is the outlier. PAR 30 is 4.6% and collections are ₹17.2 Cr against a ₹19 Cr target. 38 accounts are rolling from 1-30 into 31-60. Recommended action: run Evening recovery pulse on gold + personal loans, and assign 2 field executives for MSME visits tomorrow.',
  ptp:
    'There are 96 broken PTPs. Six are above ₹1 L, led by Kavita Joshi (housing, T Nagar, ₹9.8 L still open on a later PTP) and Priya Shekhawat (MSME, Jaipur, ₹8.2 L). Highest urgency is Arjun Nair in Koramangala — two-wheeler, DPD 67, broken yesterday. I queued it back to Kavya Menon in this demo.',
  hyd:
    'Hyderabad evening plan: 1) AI voice to 214 gold/personal accounts in DPD 1-30 between 7–9 PM. 2) WhatsApp PTP confirmation for 48 MSME cases. 3) Field visits for 12 accounts above ₹5 L. Expected recovery lift: ₹1.1–1.8 Cr if connect rate holds at 60%.',
  gold:
    'Gold loan is the strongest book this month: 24% of AUM and 11% ahead of collection plan in the West. SG Highway and Andheri West are carrying the outperformance. Two-wheeler is the lagging product — consider moving overflow capacity after 6 PM.',
}
