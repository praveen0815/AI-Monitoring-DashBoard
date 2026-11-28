import { AlertTriangle, CheckCircle2, Download, IndianRupee, Wallet } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge, statusTone } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { DataTable, type Column } from '../components/ui/DataTable'
import { Drawer } from '../components/ui/Drawer'
import { PageHeader } from '../components/ui/PageHeader'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { StatCard } from '../components/ui/StatCard'
import { useDemo } from '../context/DemoContext'
import { collectionAccounts, collectionBranches, dailyCollectionTrend } from '../data/collections'
import { formatDate, formatINR, formatNumber } from '../lib/format'
import type { CollectionAccount, CollectionStatus } from '../types'

const statusColors: Record<CollectionStatus, string> = {
  Paid: '#10b981',
  Pending: '#f59e0b',
  Overdue: '#f43f5e',
  'Partially Paid': '#7c5cfc',
}

export function Collections() {
  const { notify, period, setPeriod } = useDemo()
  const [rows, setRows] = useState(collectionAccounts)
  const [query, setQuery] = useState('')
  const [branch, setBranch] = useState('all')
  const [status, setStatus] = useState<'all' | CollectionStatus>('all')
  const [selected, setSelected] = useState<CollectionAccount | null>(null)
  const [tab, setTab] = useState<'details' | 'history'>('details')
  const [paidLift, setPaidLift] = useState(0)
  const [extraPaid, setExtraPaid] = useState(0)
  const [clearedOverdue, setClearedOverdue] = useState(0)

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      const haystack = `${row.customerId} ${row.customer} ${row.loanId} ${row.agent}`.toLowerCase()
      const matchesDate =
        period === 'today'
          ? row.dueDate === '2026-11-24' || row.status === 'Paid'
          : period === 'week'
            ? row.dueDate >= '2026-11-18'
            : true
      return (
        haystack.includes(query.toLowerCase()) &&
        (branch === 'all' || row.branch === branch) &&
        (status === 'all' || row.status === status) &&
        matchesDate
      )
    })
  }, [branch, period, query, rows, status])

  const distribution = (['Paid', 'Pending', 'Overdue', 'Partially Paid'] as CollectionStatus[]).map((item) => ({
    name: item,
    value: filtered.filter((row) => row.status === item).length,
    color: statusColors[item],
  }))

  const recent = filtered
    .filter((row) => row.status === 'Paid')
    .flatMap((row) => {
      const last = row.history[row.history.length - 1]
      return last ? [{ ...row, last }] : []
    })
    .slice(0, 5)

  const overdue = filtered.filter((row) => row.status === 'Overdue')
  const upcoming = filtered
    .filter((row) => row.status === 'Pending' && row.dueDate >= '2026-11-24')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))

  const trend = dailyCollectionTrend.map((item) => ({
    ...item,
    amount: branch === 'all' ? item.amount : Number((item.amount * 0.28).toFixed(1)),
  }))

  const markPaid = (id: string) => {
    const current = rows.find((row) => row.loanId === id)
    if (!current || current.status === 'Paid') return
    setRows((list) =>
      list.map((row) =>
        row.loanId === id
          ? {
              ...row,
              status: 'Paid',
              history: [
                ...row.history,
                {
                  id: `PAY-DEMO-${id}`,
                  date: '2026-11-24',
                  amount: row.emiAmount,
                  mode: 'UPI',
                  note: 'Marked paid in demo workbench',
                },
              ],
            }
          : row,
      ),
    )
    setPaidLift((value) => value + current.emiAmount)
    setExtraPaid((value) => value + 1)
    if (current.status === 'Overdue') setClearedOverdue((value) => value + 1)
    notify({
      title: 'Marked as paid',
      description: `${current.customer} · ${formatINR(current.emiAmount)} recorded locally. No payment gateway was used.`,
      tone: 'success',
    })
    setSelected((open) =>
      open?.loanId === id
        ? {
            ...open,
            status: 'Paid',
            history: [
              ...open.history,
              {
                id: `PAY-DEMO-${id}`,
                date: '2026-11-24',
                amount: open.emiAmount,
                mode: 'UPI',
                note: 'Marked paid in demo workbench',
              },
            ],
          }
        : open,
    )
  }

  const exportReport = () => {
    const lines = [
      'customer_id,customer,branch,loan_id,emi,due_date,status,agent',
      ...filtered.map(
        (row) =>
          `${row.customerId},${row.customer},${row.branch},${row.loanId},${row.emiAmount},${row.dueDate},${row.status},${row.agent}`,
      ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'intalksai-collections-demo.csv'
    link.click()
    URL.revokeObjectURL(url)
    notify({
      title: 'Mock report exported',
      description: `${filtered.length} rows downloaded as CSV. No live ledger was queried.`,
      tone: 'info',
    })
  }

  const columns: Column<CollectionAccount>[] = [
    {
      key: 'customerId',
      header: 'Customer ID',
      sortable: true,
      sortValue: (row) => row.customerId,
      render: (row) => <span className="font-semibold">{row.customerId}</span>,
    },
    {
      key: 'customer',
      header: 'Customer Name',
      sortable: true,
      sortValue: (row) => row.customer,
      render: (row) => (
        <div>
          <p className="font-medium">{row.customer}</p>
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
      key: 'loanId',
      header: 'Loan ID',
      sortable: true,
      sortValue: (row) => row.loanId,
      render: (row) => row.loanId,
    },
    {
      key: 'emi',
      header: 'EMI Amount',
      sortable: true,
      sortValue: (row) => row.emiAmount,
      render: (row) => <span className="font-semibold">{formatINR(row.emiAmount)}</span>,
    },
    {
      key: 'due',
      header: 'Due Date',
      sortable: true,
      sortValue: (row) => row.dueDate,
      render: (row) => formatDate(row.dueDate),
    },
    {
      key: 'status',
      header: 'Payment Status',
      sortable: true,
      sortValue: (row) => row.status,
      render: (row) => <Badge tone={statusTone(row.status)}>{row.status}</Badge>,
    },
    {
      key: 'agent',
      header: 'Collection Agent',
      sortable: true,
      sortValue: (row) => row.agent,
      render: (row) => row.agent,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <Button
            variant="soft"
            onClick={() => {
              setTab('details')
              setSelected(row)
            }}
          >
            Details
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setTab('history')
              setSelected(row)
            }}
          >
            History
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Collections Management"
        subtitle="Monitor customer payments and outstanding collections."
        actions={
          <>
            <Select
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'today', label: 'Today' },
                { value: 'week', label: 'This week' },
                { value: 'mtd', label: 'This month' },
              ]}
            />
            <Select
              value={branch}
              onChange={setBranch}
              options={[
                { value: 'all', label: 'All branches' },
                ...collectionBranches.map((item) => ({ value: item, label: item })),
              ]}
            />
            <Button variant="secondary" onClick={exportReport}>
              <Download size={16} />
              Export
            </Button>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Collections Today"
          value={formatINR(32_80_000 + paidLift, true)}
          hint={branch === 'all' ? 'network receipts' : `${branch} share, demo scaled`}
          accent="green"
          icon={IndianRupee}
        />
        <StatCard
          label="Pending Collections"
          value={formatINR(Math.max(7_50_000 - paidLift, 0), true)}
          hint="open EMI book"
          accent="orange"
          icon={Wallet}
        />
        <StatCard
          label="Successful Payments"
          value={formatNumber(386 + extraPaid)}
          hint="cleared EMIs"
          accent="cyan"
          icon={CheckCircle2}
        />
        <StatCard
          label="Overdue Customers"
          value={formatNumber(124 - clearedOverdue)}
          hint="past due date"
          accent="purple"
          icon={AlertTriangle}
        />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Daily collection trend" subtitle="Receipts in ₹ L over the last seven days" />
          <div className="h-64 px-2 pt-2 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="collFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14 }} formatter={(value) => [`₹${value}L`, 'Collected']} />
                <Area type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={2.4} fill="url(#collFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Payment status distribution" subtitle="Workbench mix for the current filters" />
          <div className="h-44 px-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={distribution} dataKey="value" innerRadius={42} outerRadius={64} paddingAngle={3}>
                  {distribution.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 px-5 pb-5">
            {distribution.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
                  {item.name}
                </span>
                <span className="font-semibold">{item.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader
          title="Collections workbench"
          subtitle="Search customers, filter status, then open details or history"
          action={
            <div className="flex flex-wrap gap-2">
              <SearchInput value={query} onChange={setQuery} placeholder="Search customers" className="w-56" />
              <Select
                value={status}
                onChange={(value) => setStatus(value as 'all' | CollectionStatus)}
                options={[
                  { value: 'all', label: 'All statuses' },
                  { value: 'Paid', label: 'Paid' },
                  { value: 'Pending', label: 'Pending' },
                  { value: 'Overdue', label: 'Overdue' },
                  { value: 'Partially Paid', label: 'Partially Paid' },
                ]}
              />
            </div>
          }
        />
        <DataTable
          key={`${query}-${branch}-${status}-${period}`}
          columns={columns}
          rows={filtered}
          rowKey={(row) => row.loanId}
          pageSize={8}
        />
      </Card>

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Recent transactions" subtitle="Latest successful EMIs in this view" />
          <List
            empty="No paid receipts in this filter."
            items={recent.map((row) => ({
              id: row.loanId,
              title: row.customer,
              meta: `${row.branch} · ${row.last.mode}`,
              value: formatINR(row.last.amount),
              badge: 'Paid',
              onClick: () => {
                setTab('history')
                setSelected(row)
              },
            }))}
          />
        </Card>
        <Card>
          <CardHeader title="Overdue payment list" subtitle="Past-due customers needing follow-up" />
          <List
            empty="No overdue accounts in this filter."
            items={overdue.map((row) => ({
              id: row.loanId,
              title: row.customer,
              meta: `${row.branch} · due ${formatDate(row.dueDate)}`,
              value: formatINR(row.emiAmount),
              badge: 'Overdue',
              onClick: () => {
                setTab('details')
                setSelected(row)
              },
            }))}
          />
        </Card>
        <Card>
          <CardHeader title="Upcoming EMI payments" subtitle="Pending instalments from today onward" />
          <List
            empty="No upcoming EMIs in this filter."
            items={upcoming.map((row) => ({
              id: row.loanId,
              title: row.customer,
              meta: `${row.branch} · ${formatDate(row.dueDate)}`,
              value: formatINR(row.emiAmount),
              badge: 'Pending',
              onClick: () => {
                setTab('details')
                setSelected(row)
              },
            }))}
          />
        </Card>
      </div>

      <Drawer
        open={Boolean(selected)}
        title={selected ? selected.customer : 'Customer'}
        subtitle={selected ? `${selected.customerId} · ${selected.loanId}` : undefined}
        onClose={() => setSelected(null)}
        footer={
          selected ? (
            <>
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button disabled={selected.status === 'Paid'} onClick={() => markPaid(selected.loanId)}>
                Mark as Paid
              </Button>
            </>
          ) : null
        }
      >
        {selected ? (
          <div>
            <div className="mb-4 flex gap-2">
              <Button variant={tab === 'details' ? 'primary' : 'secondary'} onClick={() => setTab('details')}>
                Customer details
              </Button>
              <Button variant={tab === 'history' ? 'primary' : 'secondary'} onClick={() => setTab('history')}>
                Payment history
              </Button>
            </div>
            {tab === 'details' ? (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Info label="Branch" value={selected.branch} />
                  <Info label="Product" value={selected.product} />
                  <Info label="EMI amount" value={formatINR(selected.emiAmount)} />
                  <Info label="Due date" value={formatDate(selected.dueDate)} />
                  <Info label="Outstanding" value={formatINR(selected.outstanding)} />
                  <Info label="Agent" value={selected.agent} />
                </div>
                <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-500">
                  Status <Badge tone={statusTone(selected.status)}>{selected.status}</Badge>
                  <span className="ml-2">Mark as Paid updates this browser session only. No payment is captured.</span>
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100">
                {selected.history.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-slate-500">No payment history on this demo account.</p>
                ) : (
                  selected.history.map((event) => (
                    <div key={event.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                      <div>
                        <p className="font-medium text-slate-800">{event.note}</p>
                        <p className="text-xs text-slate-400">
                          {formatDate(event.date)} · {event.mode}
                        </p>
                      </div>
                      <span className="font-semibold text-emerald-700">{formatINR(event.amount)}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ) : null}
      </Drawer>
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

function List({
  items,
  empty,
}: {
  empty: string
  items: { id: string; title: string; meta: string; value: string; badge: string; onClick?: () => void }[]
}) {
  if (items.length === 0) {
    return <p className="px-5 py-10 text-center text-sm text-slate-500">{empty}</p>
  }
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            onClick={item.onClick}
            className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left hover:bg-slate-50/80"
          >
            <span>
              <span className="block text-sm font-medium text-slate-800">{item.title}</span>
              <span className="text-xs text-slate-400">{item.meta}</span>
            </span>
            <span className="text-right">
              <span className="block text-sm font-semibold text-slate-900">{item.value}</span>
              <Badge tone={statusTone(item.badge)}>{item.badge}</Badge>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

