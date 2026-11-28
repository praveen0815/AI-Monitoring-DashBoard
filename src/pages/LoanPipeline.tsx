import { Check, CircleDot, FileCheck2, FileX2, GitBranch, Landmark, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge, statusTone } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { DataTable, type Column } from '../components/ui/DataTable'
import { Drawer } from '../components/ui/Drawer'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { StatCard } from '../components/ui/StatCard'
import { useDemo } from '../context/DemoContext'
import { loanApplications, loanBranches, pipelineStageMeta } from '../data/loans'
import { cn } from '../lib/cn'
import { formatDate, formatINR, formatNumber } from '../lib/format'
import type { LoanApplication, LoanDocument, LoanStage } from '../types'

const stageOrder: LoanStage[] = [
  'Application Submitted',
  'Document Verification',
  'Under Review',
  'Approved',
  'Disbursed',
]

export function LoanPipeline() {
  const { notify } = useDemo()
  const [rows, setRows] = useState(loanApplications)
  const [query, setQuery] = useState('')
  const [branch, setBranch] = useState('all')
  const [stage, setStage] = useState<'all' | LoanStage>('all')
  const [selected, setSelected] = useState<LoanApplication | null>(null)
  const [confirm, setConfirm] = useState<{ id: string; action: 'approve' | 'reject' } | null>(null)
  const [kpi, setKpi] = useState({
    total: 520,
    underReview: 85,
    approved: 310,
    rejected: 45,
    pending: 80,
  })

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      const haystack = `${row.id} ${row.applicant} ${row.officer} ${row.product}`.toLowerCase()
      return (
        haystack.includes(query.toLowerCase()) &&
        (branch === 'all' || row.branch === branch) &&
        (stage === 'all' || row.stage === stage)
      )
    })
  }, [branch, query, rows, stage])

  const stageCounts = pipelineStageMeta.map((item) => ({
    ...item,
    count: rows.filter((row) => row.stage === item.stage).length,
  }))

  const updateRow = (id: string, patch: (row: LoanApplication) => LoanApplication) => {
    setRows((current) => current.map((row) => (row.id === id ? patch(row) : row)))
    setSelected((open) => (open?.id === id ? patch(open) : open))
  }

  const stamp = (row: LoanApplication, next: LoanStage, note: string): LoanApplication => ({
    ...row,
    stage: next,
    timeline: [...row.timeline, { stage: next, at: '2026-11-24', note }],
  })

  const applyDecision = () => {
    if (!confirm) return
    const current = rows.find((row) => row.id === confirm.id)
    if (!current) return
    if (confirm.action === 'approve') {
      updateRow(confirm.id, (row) => stamp(row, 'Approved', 'Demo sanction recorded'))
      setKpi((value) => ({
        ...value,
        approved: value.approved + 1,
        underReview: current.stage === 'Under Review' ? value.underReview - 1 : value.underReview,
        pending: current.stage === 'Document Verification' ? value.pending - 1 : value.pending,
      }))
      notify({ title: 'Application approved', description: `${confirm.id} moved to Approved in this session.`, tone: 'success' })
    } else {
      updateRow(confirm.id, (row) => stamp(row, 'Rejected', 'Demo rejection recorded'))
      setKpi((value) => ({
        ...value,
        rejected: value.rejected + 1,
        underReview: current.stage === 'Under Review' ? value.underReview - 1 : value.underReview,
        pending: current.stage === 'Document Verification' ? value.pending - 1 : value.pending,
      }))
      notify({ title: 'Application rejected', description: `${confirm.id} declined in this demo ledger.`, tone: 'warning' })
    }
    setConfirm(null)
  }

  const disburse = (id: string) => {
    updateRow(id, (row) => stamp(row, 'Disbursed', 'Demo disbursement recorded'))
    notify({ title: 'Marked disbursed', description: `${id} funds marked released locally.`, tone: 'success' })
  }

  const toggleDocument = (id: string, name: string) => {
    const cycle: Record<LoanDocument['status'], LoanDocument['status']> = {
      Pending: 'Received',
      Received: 'Verified',
      Verified: 'Pending',
    }
    updateRow(id, (row) => ({
      ...row,
      documents: row.documents.map((doc) => (doc.name === name ? { ...doc, status: cycle[doc.status] } : doc)),
    }))
  }

  const columns: Column<LoanApplication>[] = [
    {
      key: 'id',
      header: 'Application ID',
      sortable: true,
      sortValue: (row) => row.id,
      render: (row) => <span className="font-semibold">{row.id}</span>,
    },
    {
      key: 'applicant',
      header: 'Customer Name',
      sortable: true,
      sortValue: (row) => row.applicant,
      render: (row) => (
        <div>
          <p className="font-medium">{row.applicant}</p>
          <p className="text-xs text-slate-400">{row.mobile}</p>
        </div>
      ),
    },
    {
      key: 'branch',
      header: 'Branch',
      sortable: true,
      sortValue: (row) => row.branch,
      render: (row) => row.branch,
    },
    {
      key: 'product',
      header: 'Loan Type',
      sortable: true,
      sortValue: (row) => row.product,
      render: (row) => row.product,
    },
    {
      key: 'amount',
      header: 'Loan Amount',
      sortable: true,
      sortValue: (row) => row.amount,
      render: (row) => <span className="font-semibold">{formatINR(row.amount)}</span>,
    },
    {
      key: 'date',
      header: 'Application Date',
      sortable: true,
      sortValue: (row) => row.submittedOn,
      render: (row) => formatDate(row.submittedOn),
    },
    {
      key: 'stage',
      header: 'Current Stage',
      sortable: true,
      sortValue: (row) => row.stage,
      render: (row) => <Badge tone={statusTone(row.stage)}>{row.stage}</Badge>,
    },
    {
      key: 'officer',
      header: 'Assigned Staff',
      sortable: true,
      sortValue: (row) => row.officer,
      render: (row) => row.officer,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Button variant="soft" onClick={() => setSelected(row)}>
          View details
        </Button>
      ),
    },
  ]

  const canDecide =
    selected &&
    selected.stage !== 'Rejected' &&
    selected.stage !== 'Disbursed' &&
    selected.stage !== 'Approved'

  return (
    <div>
      <PageHeader
        title="Loan Pipeline"
        subtitle="Track loan applications from submission to disbursement."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total Applications" value={formatNumber(kpi.total)} hint="year-to-date book" accent="blue" icon={GitBranch} />
        <StatCard label="Under Review" value={formatNumber(kpi.underReview)} hint="credit desk" accent="purple" icon={FileCheck2} />
        <StatCard label="Approved" value={formatNumber(kpi.approved)} hint="sanctioned" accent="green" icon={ThumbsUp} />
        <StatCard label="Rejected" value={formatNumber(kpi.rejected)} hint="declined files" accent="orange" icon={ThumbsDown} />
        <StatCard label="Pending Approval" value={formatNumber(kpi.pending)} hint="document queue" accent="cyan" icon={Landmark} />
      </div>

      <Card className="mt-5 p-5">
        <h3 className="font-display text-xl font-semibold text-slate-900">Loan pipeline stages</h3>
        <p className="mt-0.5 text-sm text-slate-500">Click a stage to filter the workbench. Counts are from this demo ledger.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          {stageCounts.map((item, index) => (
            <button
              key={item.stage}
              type="button"
              onClick={() => setStage((current) => (current === item.stage ? 'all' : item.stage))}
              className={cn(
                'rounded-2xl border px-3 py-3 text-left transition',
                stage === item.stage ? 'border-brand-500 bg-brand-50' : 'border-slate-100 bg-slate-50/80 hover:bg-white',
              )}
            >
              <p className="text-[13px] font-semibold tracking-wide text-slate-500 uppercase">
                {index + 1}. {item.stage}
              </p>
              <p className="font-display mt-2 text-[30px] leading-none font-bold text-slate-900 sm:text-[32px]">{item.count}</p>
              <div className="mt-3 h-1.5 rounded-full" style={{ background: item.color }} />
            </button>
          ))}
        </div>
      </Card>

      <Card className="mt-5">
        <CardHeader
          title="Loan applications"
          subtitle="Search, filter by branch or stage, then open the file"
          action={
            <div className="flex flex-wrap gap-2">
              <SearchInput value={query} onChange={setQuery} placeholder="Search applications" className="w-56" />
              <Select
                value={branch}
                onChange={setBranch}
                options={[
                  { value: 'all', label: 'All branches' },
                  ...loanBranches.map((item) => ({ value: item, label: item })),
                ]}
              />
              <Select
                value={stage}
                onChange={(value) => setStage(value as 'all' | LoanStage)}
                options={[
                  { value: 'all', label: 'All stages' },
                  ...pipelineStageMeta.map((item) => ({ value: item.stage, label: item.stage })),
                ]}
              />
            </div>
          }
        />
        <DataTable
          key={`${query}-${branch}-${stage}`}
          columns={columns}
          rows={filtered}
          rowKey={(row) => row.id}
          pageSize={8}
        />
      </Card>

      <Drawer
        open={Boolean(selected)}
        title={selected ? selected.applicant : 'Application'}
        subtitle={selected ? `${selected.id} · ${selected.branch}` : undefined}
        onClose={() => setSelected(null)}
        footer={
          selected ? (
            <>
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Close
              </Button>
              {canDecide ? (
                <>
                  <Button variant="danger" onClick={() => setConfirm({ id: selected.id, action: 'reject' })}>
                    <FileX2 size={15} /> Reject
                  </Button>
                  <Button onClick={() => setConfirm({ id: selected.id, action: 'approve' })}>
                    <ThumbsUp size={15} /> Approve
                  </Button>
                </>
              ) : null}
              {selected.stage === 'Approved' ? (
                <Button onClick={() => disburse(selected.id)}>Mark disbursed</Button>
              ) : null}
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <Info label="Loan type" value={selected.product} />
              <Info label="Amount" value={formatINR(selected.amount)} />
              <Info label="Tenure" value={`${selected.tenureMonths} months`} />
              <Info label="Credit score" value={String(selected.score)} />
              <Info label="Assigned staff" value={selected.officer} />
              <Info label="Purpose" value={selected.purpose} />
            </div>
            <Badge tone={statusTone(selected.stage)}>{selected.stage}</Badge>

            <section>
              <h3 className="mb-3 text-xs font-semibold tracking-[0.16em] text-slate-400 uppercase">Document checklist</h3>
              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100">
                {selected.documents.map((doc) => (
                  <button
                    key={doc.name}
                    type="button"
                    onClick={() => toggleDocument(selected.id, doc.name)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-sm hover:bg-slate-50"
                  >
                    <span className="font-medium text-slate-800">{doc.name}</span>
                    <Badge tone={statusTone(doc.status)}>{doc.status}</Badge>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-400">Click a document to cycle Pending → Received → Verified. Local demo only.</p>
            </section>

            <section>
              <h3 className="mb-3 text-xs font-semibold tracking-[0.16em] text-slate-400 uppercase">Application progress</h3>
              <ol className="space-y-3">
                {[...stageOrder, 'Rejected' as LoanStage].map((item) => {
                  const hit = selected.timeline.find((event) => event.stage === item)
                  const current = selected.stage === item
                  if (item === 'Rejected' && selected.stage !== 'Rejected') return null
                  return (
                    <li key={item} className="flex gap-3">
                      <span
                        className={cn(
                          'mt-0.5 flex h-6 w-6 items-center justify-center rounded-full',
                          hit ? 'bg-emerald-500 text-white' : current ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-400',
                        )}
                      >
                        {hit ? <Check size={12} /> : <CircleDot size={12} />}
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-slate-800">{item}</span>
                        <span className="text-xs text-slate-400">
                          {hit ? `${formatDate(hit.at)} · ${hit.note}` : current ? 'In progress' : 'Not reached'}
                        </span>
                      </span>
                    </li>
                  )
                })}
              </ol>
            </section>
          </div>
        ) : null}
      </Drawer>

      <Modal
        open={Boolean(confirm)}
        title={confirm?.action === 'approve' ? 'Confirm approval' : 'Confirm rejection'}
        onClose={() => setConfirm(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button variant={confirm?.action === 'reject' ? 'danger' : 'primary'} onClick={applyDecision}>
              {confirm?.action === 'approve' ? 'Approve application' : 'Reject application'}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-slate-600">
          {confirm?.action === 'approve'
            ? `${confirm.id} will move to Approved in this browser session. No core banking posting is made.`
            : `${confirm?.id} will be marked Rejected locally. The customer is not notified.`}
        </p>
      </Modal>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 px-3 py-2">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-slate-800">{value}</p>
    </div>
  )
}
