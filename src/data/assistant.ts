export const suggestedQuestions = [
  'Which branch has the highest pending collections?',
  "Show today's collection performance.",
  'Which agents have the most pending tasks?',
  'Generate a branch performance summary.',
  'Identify branches that need attention.',
]

export const mockReplies = {
  pendingBranch:
    'Coimbatore currently has the highest pending book in this demo ledger at ₹2.4L, ahead of Salem (₹2.05L) and Chennai (₹2.1L). Collections today in Coimbatore are ₹6.2L against a weaker recovery score of 71. Suggested demo action: open Branch Overview for Coimbatore and queue the evening follow-up list.',
  today:
    'Today’s simulated collection snapshot: ₹32.8L received (386 successful payments) with ₹7.5L still pending and 124 overdue customers. Chennai led the day at ₹12.4L, followed by Bangalore at ₹9.8L. Week 4 is tracking above the ₹32L target on the Executive Dashboard.',
  agents:
    'Agents with the most open work in this demo roster: Senthil N (Coimbatore) 15 assigned / 9 completed, Shalini V (Tiruppur) 15 / 12, and Vignesh Kumar (Salem BM) 10 / 6. Nithya R is Inactive with 4 of 8 credit tasks closed. None of these figures are live — they come from the Team Performance mock file.',
  summary:
    'GroupLoan network (demo): 12 branches, 10 active, 2 needing attention. Collections today ₹32.8L vs ₹7.5L pending. Strongest recovery: Chennai (94) and Bangalore (88). Pipeline shows 520 applications YTD with 85 under review and 80 pending approval. This briefing is scripted for the product walkthrough.',
  attention:
    'Two branches are flagged Needs Attention: Coimbatore – RS Puram (performance 71, pending ₹2.4L, 28 collection follow-ups) and Salem – Fairlands (performance 68, pending ₹2.05L). Both sit below the recovery plan. I can pretend to draft a manager note — still a simulated response only.',
  insights:
    'Insights Agent online (demo). I can summarise pending books, branch scores and recovery gaps from the static November ledger. Ask one of the suggested questions to see a prepared answer.',
  tasks:
    'Task Manager Agent online (demo). I track assigned vs completed work for the mock roster. Try asking which agents have the most pending tasks.',
  collections:
    'Collection Assistant online (demo). I can brief today’s receipts, overdue customers and EMI queues using the Collections mock data. No payment is ever posted.',
  reporting:
    'Reporting Agent online (demo). I can assemble a branch performance summary or a chairman briefing from static MIS cards. Export still happens only as a local CSV on the Reports page.',
  default:
    'This assistant only plays back prepared demo copy. I do not call a model or an API. Try a suggested question, or open one of the four agents above to steer the script.',
}

export const historySeed = [
  {
    id: 'th-01',
    title: 'Pending collections by branch',
    preview: 'Coimbatore leads pending book…',
    time: '10:18',
  },
  {
    id: 'th-02',
    title: "Today's collection briefing",
    preview: '₹32.8L received across the network…',
    time: '09:42',
  },
  {
    id: 'th-03',
    title: 'Branches needing attention',
    preview: 'Coimbatore and Salem flagged…',
    time: 'Yesterday',
  },
]
