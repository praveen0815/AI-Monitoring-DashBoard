import type { CollectionAccount, CollectionStatus, LoanProduct, PaymentEvent } from '../types'

function history(events: [string, number, PaymentEvent['mode'], string][]): PaymentEvent[] {
  return events.map(([date, amount, mode, note], index) => ({
    id: `PAY-${date.replace(/-/g, '')}-${index + 1}`,
    date,
    amount,
    mode,
    note,
  }))
}

function row(input: {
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
  events: [string, number, PaymentEvent['mode'], string][]
}): CollectionAccount {
  const { events, ...rest } = input
  return { ...rest, history: history(events) }
}

export const collectionAccounts: CollectionAccount[] = [
  row({
    customerId: 'CUS-10021',
    customer: 'Meera Iyer',
    mobile: '98400 11221',
    branch: 'Chennai',
    loanId: 'GL-88211',
    product: 'Personal Loan',
    emiAmount: 8_450,
    dueDate: '2026-11-24',
    outstanding: 1_85_400,
    agent: 'Priya Suresh',
    status: 'Paid',
    events: [
      ['2026-09-24', 8_450, 'NACH', 'September EMI'],
      ['2026-10-24', 8_450, 'NACH', 'October EMI'],
      ['2026-11-24', 8_450, 'UPI', 'November EMI cleared'],
    ],
  }),
  row({
    customerId: 'CUS-10034',
    customer: 'Rohit Shenoy',
    mobile: '99001 44556',
    branch: 'Bangalore',
    loanId: 'GL-77402',
    product: 'MSME Working Capital',
    emiAmount: 22_000,
    dueDate: '2026-11-22',
    outstanding: 6_40_000,
    agent: 'Ananya Gowda',
    status: 'Overdue',
    events: [
      ['2026-09-22', 22_000, 'NEFT', 'September EMI'],
      ['2026-10-22', 11_000, 'UPI', 'Partial October EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10048',
    customer: 'Kavitha M',
    mobile: '98422 77881',
    branch: 'Coimbatore',
    loanId: 'GL-66190',
    product: 'Gold Loan',
    emiAmount: 6_800,
    dueDate: '2026-11-26',
    outstanding: 96_000,
    agent: 'Senthil N',
    status: 'Pending',
    events: [
      ['2026-09-26', 6_800, 'Cash', 'September EMI'],
      ['2026-10-26', 6_800, 'UPI', 'October EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10055',
    customer: 'Karthikeyan S',
    mobile: '97891 33440',
    branch: 'Trichy',
    loanId: 'GL-55112',
    product: 'Two-Wheeler',
    emiAmount: 4_250,
    dueDate: '2026-11-20',
    outstanding: 48_900,
    agent: 'Revathi D',
    status: 'Overdue',
    events: [
      ['2026-09-20', 4_250, 'NACH', 'September EMI'],
      ['2026-10-20', 4_250, 'NACH', 'October EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10061',
    customer: 'Meenakshi Sundaram',
    mobile: '98421 55670',
    branch: 'Madurai',
    loanId: 'GL-44028',
    product: 'Affordable Housing',
    emiAmount: 18_600,
    dueDate: '2026-11-28',
    outstanding: 9_80_000,
    agent: 'Ganesh P',
    status: 'Pending',
    events: [
      ['2026-09-28', 18_600, 'NACH', 'September EMI'],
      ['2026-10-28', 18_600, 'NACH', 'October EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10070',
    customer: 'Vignesh Kumar',
    mobile: '98944 22018',
    branch: 'Salem',
    loanId: 'GL-33901',
    product: 'Personal Loan',
    emiAmount: 7_200,
    dueDate: '2026-11-18',
    outstanding: 1_12_000,
    agent: 'Nithya R',
    status: 'Overdue',
    events: [
      ['2026-08-18', 7_200, 'UPI', 'August EMI'],
      ['2026-09-18', 3_600, 'Cash', 'Partial September EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10082',
    customer: 'Anandhi Palanisamy',
    mobile: '98427 11990',
    branch: 'Erode',
    loanId: 'GL-22876',
    product: 'Education Loan',
    emiAmount: 9_100,
    dueDate: '2026-11-24',
    outstanding: 3_45_000,
    agent: 'Murali S',
    status: 'Paid',
    events: [
      ['2026-10-24', 9_100, 'NACH', 'October EMI'],
      ['2026-11-24', 9_100, 'NACH', 'November EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10091',
    customer: 'Pradeep Ganesan',
    mobile: '97893 44112',
    branch: 'Tiruppur',
    loanId: 'GL-11954',
    product: 'Gold Loan',
    emiAmount: 5_400,
    dueDate: '2026-11-25',
    outstanding: 1_58_000,
    agent: 'Shalini V',
    status: 'Partially Paid',
    events: [
      ['2026-10-25', 5_400, 'UPI', 'October EMI'],
      ['2026-11-24', 2_700, 'UPI', 'Half November EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10104',
    customer: 'Fathima Banu',
    mobile: '98943 66721',
    branch: 'Vellore',
    loanId: 'GL-90812',
    product: 'MSME Working Capital',
    emiAmount: 16_500,
    dueDate: '2026-11-30',
    outstanding: 8_20_000,
    agent: 'Sanjay V',
    status: 'Pending',
    events: [
      ['2026-09-30', 16_500, 'NEFT', 'September EMI'],
      ['2026-10-30', 16_500, 'NEFT', 'October EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10118',
    customer: 'Rajendran P',
    mobile: '94435 22880',
    branch: 'Thanjavur',
    loanId: 'GL-80765',
    product: 'Two-Wheeler',
    emiAmount: 3_850,
    dueDate: '2026-11-24',
    outstanding: 36_500,
    agent: 'Bhuvana S',
    status: 'Paid',
    events: [
      ['2026-10-24', 3_850, 'Cash', 'October EMI'],
      ['2026-11-24', 3_850, 'UPI', 'November EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10127',
    customer: 'Nithya Krishnan',
    mobile: '98402 33119',
    branch: 'Hosur',
    loanId: 'GL-70644',
    product: 'Personal Loan',
    emiAmount: 7_800,
    dueDate: '2026-11-21',
    outstanding: 2_10_000,
    agent: 'Vikram J',
    status: 'Overdue',
    events: [
      ['2026-09-21', 7_800, 'NACH', 'September EMI'],
      ['2026-10-21', 7_800, 'NACH', 'October EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10133',
    customer: 'Jeyaraj M',
    mobile: '98652 44108',
    branch: 'Tuticorin',
    loanId: 'GL-60521',
    product: 'Affordable Housing',
    emiAmount: 14_200,
    dueDate: '2026-11-29',
    outstanding: 12_40_000,
    agent: 'Anitha C',
    status: 'Pending',
    events: [
      ['2026-09-29', 14_200, 'NACH', 'September EMI'],
      ['2026-10-29', 14_200, 'NACH', 'October EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10141',
    customer: 'Selvi A',
    mobile: '94880 22109',
    branch: 'Madurai',
    loanId: 'GL-50490',
    product: 'Gold Loan',
    emiAmount: 4_900,
    dueDate: '2026-11-24',
    outstanding: 72_000,
    agent: 'Thendral M',
    status: 'Paid',
    events: [
      ['2026-10-24', 4_900, 'Cash', 'October EMI'],
      ['2026-11-24', 4_900, 'Cash', 'November EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10152',
    customer: 'Imran Pasha',
    mobile: '97312 00845',
    branch: 'Bangalore',
    loanId: 'GL-40388',
    product: 'Personal Loan',
    emiAmount: 6_150,
    dueDate: '2026-11-27',
    outstanding: 1_24_000,
    agent: 'Rohit Shenoy',
    status: 'Partially Paid',
    events: [
      ['2026-10-27', 6_150, 'UPI', 'October EMI'],
      ['2026-11-24', 3_000, 'UPI', 'Partial November EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10160',
    customer: 'Arun Kumar',
    mobile: '98410 66772',
    branch: 'Chennai',
    loanId: 'GL-30217',
    product: 'Two-Wheeler',
    emiAmount: 3_200,
    dueDate: '2026-11-25',
    outstanding: 28_400,
    agent: 'Karthik R',
    status: 'Pending',
    events: [
      ['2026-10-25', 3_200, 'NACH', 'October EMI'],
    ],
  }),
  row({
    customerId: 'CUS-10174',
    customer: 'Aishwarya P',
    mobile: '90037 44120',
    branch: 'Coimbatore',
    loanId: 'GL-20109',
    product: 'Education Loan',
    emiAmount: 8_900,
    dueDate: '2026-12-02',
    outstanding: 2_75_000,
    agent: 'Naveen Raj',
    status: 'Pending',
    events: [
      ['2026-10-02', 8_900, 'NACH', 'October EMI'],
      ['2026-11-02', 8_900, 'NACH', 'November EMI'],
    ],
  }),
]

export const dailyCollectionTrend = [
  { day: '18 Nov', amount: 24.6 },
  { day: '19 Nov', amount: 26.1 },
  { day: '20 Nov', amount: 22.8 },
  { day: '21 Nov', amount: 28.4 },
  { day: '22 Nov', amount: 29.7 },
  { day: '23 Nov', amount: 21.5 },
  { day: '24 Nov', amount: 32.8 },
]

export const collectionBranches = [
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
