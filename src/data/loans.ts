import type { LoanApplication, LoanDocument, LoanStage, LoanTimelineEvent, LoanProduct } from '../types'

const pipelineOrder: LoanStage[] = [
  'Application Submitted',
  'Document Verification',
  'Under Review',
  'Approved',
  'Disbursed',
]

function documents(stage: LoanStage): LoanDocument[] {
  const verifiedUntil =
    stage === 'Application Submitted' ? 0 : stage === 'Document Verification' ? 2 : 4
  const names = ['KYC – Aadhaar & PAN', 'Address proof', 'Income documents', 'Bank statements', 'Photograph']
  return names.map((name, index) => ({
    name,
    status: index < verifiedUntil ? 'Verified' : index === verifiedUntil ? 'Received' : 'Pending',
  }))
}

function timeline(stage: LoanStage, submittedOn: string): LoanTimelineEvent[] {
  const start = new Date(`${submittedOn}T09:00:00`)
  const notes: Record<LoanStage, string> = {
    'Application Submitted': 'Application captured at branch',
    'Document Verification': 'Ops started document checklist',
    'Under Review': 'Credit desk reviewing policy fit',
    Approved: 'Sanction letter generated',
    Disbursed: 'Funds released to customer account',
    Rejected: 'Application declined after review',
  }
  if (stage === 'Rejected') {
    return [
      { stage: 'Application Submitted', at: submittedOn, note: notes['Application Submitted'] },
      { stage: 'Document Verification', at: submittedOn, note: notes['Document Verification'] },
      { stage: 'Rejected', at: submittedOn, note: notes.Rejected },
    ]
  }
  const index = pipelineOrder.indexOf(stage)
  return pipelineOrder.slice(0, index + 1).map((item, offset) => {
    const at = new Date(start)
    at.setDate(start.getDate() + offset)
    return { stage: item, at: at.toISOString().slice(0, 10), note: notes[item] }
  })
}

function app(input: {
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
}): LoanApplication {
  return {
    ...input,
    documents: documents(input.stage),
    timeline: timeline(input.stage, input.submittedOn),
  }
}

export const pipelineStageMeta: { stage: LoanStage; color: string }[] = [
  { stage: 'Application Submitted', color: '#1d6fe9' },
  { stage: 'Document Verification', color: '#06b6d4' },
  { stage: 'Under Review', color: '#7c5cfc' },
  { stage: 'Approved', color: '#10b981' },
  { stage: 'Disbursed', color: '#0ea5e9' },
  { stage: 'Rejected', color: '#f43f5e' },
]

export const loanApplications: LoanApplication[] = [
  app({
    id: 'APP-90211',
    applicant: 'Ishita Kapoor',
    mobile: '98400 22110',
    product: 'Personal Loan',
    amount: 4_50_000,
    tenureMonths: 36,
    stage: 'Under Review',
    score: 742,
    officer: 'Priya Suresh',
    branch: 'Chennai',
    submittedOn: '2026-11-20',
    purpose: 'Home renovation',
  }),
  app({
    id: 'APP-90198',
    applicant: 'Rohit Shenoy',
    mobile: '99001 44556',
    product: 'MSME Working Capital',
    amount: 18_00_000,
    tenureMonths: 24,
    stage: 'Document Verification',
    score: 701,
    officer: 'Ananya Gowda',
    branch: 'Bangalore',
    submittedOn: '2026-11-22',
    purpose: 'Inventory purchase',
  }),
  app({
    id: 'APP-90176',
    applicant: 'Lakshmi Priya',
    mobile: '98410 66721',
    product: 'Gold Loan',
    amount: 2_40_000,
    tenureMonths: 12,
    stage: 'Approved',
    score: 768,
    officer: 'Karthik R',
    branch: 'Chennai',
    submittedOn: '2026-11-18',
    purpose: 'Education fees',
  }),
  app({
    id: 'APP-90155',
    applicant: 'Aditya Menon',
    mobile: '97412 33008',
    product: 'Two-Wheeler',
    amount: 1_15_000,
    tenureMonths: 24,
    stage: 'Disbursed',
    score: 731,
    officer: 'Revathi D',
    branch: 'Trichy',
    submittedOn: '2026-11-12',
    purpose: 'Vehicle purchase',
  }),
  app({
    id: 'APP-90140',
    applicant: 'Kavitha M',
    mobile: '98422 77881',
    product: 'Affordable Housing',
    amount: 22_50_000,
    tenureMonths: 180,
    stage: 'Application Submitted',
    score: 690,
    officer: 'Senthil N',
    branch: 'Coimbatore',
    submittedOn: '2026-11-24',
    purpose: 'House construction',
  }),
  app({
    id: 'APP-90122',
    applicant: 'Vignesh Kumar',
    mobile: '98944 22018',
    product: 'Education Loan',
    amount: 8_75_000,
    tenureMonths: 60,
    stage: 'Rejected',
    score: 612,
    officer: 'Nithya R',
    branch: 'Salem',
    submittedOn: '2026-11-16',
    purpose: 'Overseas study',
  }),
  app({
    id: 'APP-90109',
    applicant: 'Anandhi Palanisamy',
    mobile: '98427 11990',
    product: 'Personal Loan',
    amount: 3_20_000,
    tenureMonths: 24,
    stage: 'Approved',
    score: 755,
    officer: 'Murali S',
    branch: 'Erode',
    submittedOn: '2026-11-19',
    purpose: 'Medical expenses',
  }),
  app({
    id: 'APP-90088',
    applicant: 'Pradeep Ganesan',
    mobile: '97893 44112',
    product: 'MSME Working Capital',
    amount: 12_00_000,
    tenureMonths: 36,
    stage: 'Under Review',
    score: 718,
    officer: 'Shalini V',
    branch: 'Tiruppur',
    submittedOn: '2026-11-17',
    purpose: 'Working capital',
  }),
  app({
    id: 'APP-90071',
    applicant: 'Fathima Banu',
    mobile: '98943 66721',
    product: 'Gold Loan',
    amount: 1_80_000,
    tenureMonths: 12,
    stage: 'Disbursed',
    score: 780,
    officer: 'Sanjay V',
    branch: 'Vellore',
    submittedOn: '2026-11-14',
    purpose: 'Festival expenses',
  }),
  app({
    id: 'APP-90054',
    applicant: 'Rajendran P',
    mobile: '94435 22880',
    product: 'Two-Wheeler',
    amount: 95_000,
    tenureMonths: 18,
    stage: 'Document Verification',
    score: 688,
    officer: 'Bhuvana S',
    branch: 'Thanjavur',
    submittedOn: '2026-11-23',
    purpose: 'Commute to work',
  }),
  app({
    id: 'APP-90041',
    applicant: 'Nithya Krishnan',
    mobile: '98402 33119',
    product: 'Personal Loan',
    amount: 2_75_000,
    tenureMonths: 36,
    stage: 'Under Review',
    score: 729,
    officer: 'Vikram J',
    branch: 'Hosur',
    submittedOn: '2026-11-21',
    purpose: 'Debt consolidation',
  }),
  app({
    id: 'APP-90033',
    applicant: 'Jeyaraj M',
    mobile: '98652 44108',
    product: 'Affordable Housing',
    amount: 16_50_000,
    tenureMonths: 120,
    stage: 'Application Submitted',
    score: 704,
    officer: 'Anitha C',
    branch: 'Tuticorin',
    submittedOn: '2026-11-24',
    purpose: 'Plot purchase',
  }),
  app({
    id: 'APP-90021',
    applicant: 'Meenakshi Sundaram',
    mobile: '98421 55670',
    product: 'Gold Loan',
    amount: 3_10_000,
    tenureMonths: 12,
    stage: 'Approved',
    score: 761,
    officer: 'Ganesh P',
    branch: 'Madurai',
    submittedOn: '2026-11-15',
    purpose: 'Business top-up',
  }),
  app({
    id: 'APP-90018',
    applicant: 'Selvi A',
    mobile: '94880 22109',
    product: 'Education Loan',
    amount: 6_40_000,
    tenureMonths: 48,
    stage: 'Document Verification',
    score: 711,
    officer: 'Thendral M',
    branch: 'Madurai',
    submittedOn: '2026-11-22',
    purpose: 'College fees',
  }),
  app({
    id: 'APP-90009',
    applicant: 'Imran Pasha',
    mobile: '97312 00845',
    product: 'Personal Loan',
    amount: 1_90_000,
    tenureMonths: 24,
    stage: 'Rejected',
    score: 598,
    officer: 'Rohit Shenoy',
    branch: 'Bangalore',
    submittedOn: '2026-11-13',
    purpose: 'Personal expenses',
  }),
  app({
    id: 'APP-89994',
    applicant: 'Karthikeyan S',
    mobile: '97891 33440',
    product: 'Two-Wheeler',
    amount: 1_05_000,
    tenureMonths: 24,
    stage: 'Disbursed',
    score: 736,
    officer: 'Mohan Babu',
    branch: 'Trichy',
    submittedOn: '2026-11-10',
    purpose: 'Family vehicle',
  }),
]

export const loanBranches = [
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
