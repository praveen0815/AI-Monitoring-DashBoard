import { Building2, MapPin, Phone, Plus, TriangleAlert, UserRound, Users, type LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Badge, statusTone } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DataTable, type Column } from '../components/ui/DataTable'
import { Drawer } from '../components/ui/Drawer'
import { Modal } from '../components/ui/Modal'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { useDemo } from '../context/DemoContext'
import { cn } from '../lib/cn'
import { branchesSeed } from '../data/branches'
import { formatDate, formatINR } from '../lib/format'
import type { Branch, BranchLocation, BranchStatus } from '../types'

function performanceLabel(score: number) {
  if (score >= 90) return 'Excellent'
  if (score >= 80) return 'Good'
  if (score >= 70) return 'Average'
  return 'Poor'
}

export function BranchOverview() {
  const { notify } = useDemo()
  const [rows, setRows] = useState(branchesSeed)
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState<'all' | BranchLocation>('all')
  const [status, setStatus] = useState<'all' | BranchStatus>('all')
  const [selected, setSelected] = useState<Branch | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newCity, setNewCity] = useState('')
  const [newLocation, setNewLocation] = useState<BranchLocation>('Tamil Nadu')
  const [newManager, setNewManager] = useState('')

  const filtered = useMemo(() => {
    return rows.filter((branch) => {
      const haystack = `${branch.id} ${branch.name} ${branch.city} ${branch.manager}`.toLowerCase()
      return (
        haystack.includes(query.toLowerCase()) &&
        (location === 'all' || branch.location === location) &&
        (status === 'all' || branch.status === status)
      )
    })
  }, [location, query, rows, status])

  const total = rows.length
  const active = rows.filter((row) => row.status === 'Active').length
  const attention = rows.filter((row) => row.status === 'Needs Attention').length
  const managers = new Set(rows.map((row) => row.manager)).size

  const createBranch = () => {
    if (!newName.trim() || !newCity.trim() || !newManager.trim()) {
      notify({ title: 'Missing details', description: 'Name, city and manager are required.', tone: 'warning' })
      return
    }
    const id = `GL-${newCity.slice(0, 3).toUpperCase()}-${String(rows.length + 1).padStart(2, '0')}`
    const next: Branch = {
      id,
      name: newName.trim(),
      city: newCity.trim(),
      location: newLocation,
      address: `${newCity.trim()} · address to be confirmed`,
      phone: '044-0000-0000',
      openedOn: new Date().toISOString().slice(0, 10),
      manager: newManager.trim(),
      managerPhone: '00000 00000',
      managerEmail: `${newManager.trim().toLowerCase().replace(/\s+/g, '.')}@intalksai.com`,
      managerTenure: 'New',
      staffCount: 4,
      staff: [
        { id: `${id}-S1`, name: 'Staff to assign', role: 'Collection Officer', shift: 'On duty' },
      ],
      collectionToday: 0,
      pendingCollection: 0,
      performance: 0,
      status: 'Inactive',
      groupLoans: 0,
      monthly: [
        { month: 'Jun', collected: 0, target: 20 },
        { month: 'Jul', collected: 0, target: 20 },
        { month: 'Aug', collected: 0, target: 20 },
        { month: 'Sep', collected: 0, target: 20 },
        { month: 'Oct', collected: 0, target: 20 },
        { month: 'Nov', collected: 0, target: 20 },
      ],
      pendingTasks: [
        { label: 'Complete branch onboarding', count: 1 },
        { label: 'Assign staff roster', count: 1 },
      ],
    }
    setRows((current) => [next, ...current])
    setAddOpen(false)
    setNewName('')
    setNewCity('')
    setNewManager('')
    notify({ title: 'Branch added', description: `${next.name} is in this demo session as Inactive.`, tone: 'success' })
  }

  const columns: Column<Branch>[] = [
    {
      key: 'id',
      header: 'Branch ID',
      sortable: true,
      sortValue: (row) => row.id,
      render: (row) => <span className="text-[15px] font-semibold text-slate-900">{row.id}</span>,
    },
    {
      key: 'name',
      header: 'Branch Name',
      sortable: true,
      sortValue: (row) => row.city,
      render: (row) => (
        <div>
          <p className="text-[16px] font-semibold text-slate-900">{row.city}</p>
          <p className="mt-0.5 text-[13px] leading-5 text-slate-500">{row.name}</p>
        </div>
      ),
    },
    {
      key: 'manager',
      header: 'Branch Manager',
      sortable: true,
      sortValue: (row) => row.manager,
      render: (row) => <span className="text-[15px] text-slate-800">{row.manager}</span>,
    },
    {
      key: 'staff',
      header: 'Total Staff',
      sortable: true,
      sortValue: (row) => row.staffCount,
      render: (row) => <span className="text-[15px] font-medium text-slate-800">{row.staffCount}</span>,
    },
    {
      key: 'today',
      header: 'Collection Today',
      sortable: true,
      sortValue: (row) => row.collectionToday,
      render: (row) => (
        <span className="text-[15px] font-semibold text-emerald-700">{formatINR(row.collectionToday, true)}</span>
      ),
    },
    {
      key: 'pending',
      header: 'Pending Collection',
      sortable: true,
      sortValue: (row) => row.pendingCollection,
      render: (row) => (
        <span className="text-[15px] font-semibold text-amber-700">{formatINR(row.pendingCollection, true)}</span>
      ),
    },
    {
      key: 'performance',
      header: 'Performance',
      sortable: true,
      sortValue: (row) => row.performance,
      render: (row) => (
        <div className="min-w-[110px]">
          <div className="mb-1 flex items-center justify-between text-[13px]">
            <span className="font-semibold text-slate-800">{row.performance}%</span>
            <span className="text-slate-500">{performanceLabel(row.performance)}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className={row.performance >= 80 ? 'h-full bg-emerald-500' : row.performance >= 70 ? 'h-full bg-amber-500' : 'h-full bg-rose-500'}
              style={{ width: `${Math.min(row.performance, 100)}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (row) => row.status,
      render: (row) => (
        <Badge tone={statusTone(row.status)} className="px-3 py-1 text-[13px]">
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex gap-1">
          <Button variant="soft" className="text-[15px]" onClick={() => setSelected(row)}>
            View Details
          </Button>
          <Button
            variant="ghost"
            className="text-[15px]"
            onClick={() =>
              notify({
                title: `Calling ${row.manager}`,
                description: 'This is a demo contact action. No call is placed.',
                tone: 'info',
              })
            }
          >
            <Phone size={16} />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-[30px] font-bold leading-tight tracking-tight text-slate-900">
            Branch Overview
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-6 text-slate-500">
            Monitor and manage all NBFC branches.
          </p>
        </div>
        <Button className="text-[15px]" onClick={() => setAddOpen(true)}>
          <Plus size={18} />
          Add Branch
        </Button>
      </div>

      <div className="mb-5 flex flex-wrap gap-3">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search branch"
          className="w-full text-[15px] md:w-72 [&_input]:text-[15px] [&_input]:placeholder:text-[15px]"
        />
        <Select
          className="text-[15px] [&_button]:text-[15px] [&_button]:py-2.5"
          value={location}
          onChange={(value) => setLocation(value as 'all' | BranchLocation)}
          options={[
            { value: 'all', label: 'All locations' },
            { value: 'Tamil Nadu', label: 'Tamil Nadu' },
            { value: 'Karnataka', label: 'Karnataka' },
          ]}
        />
        <Select
          className="text-[15px] [&_button]:text-[15px] [&_button]:py-2.5"
          value={status}
          onChange={(value) => setStatus(value as 'all' | BranchStatus)}
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'Active', label: 'Active' },
            { value: 'Needs Attention', label: 'Needs Attention' },
            { value: 'Inactive', label: 'Inactive' },
          ]}
        />
      </div>

      <div className="mb-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <BranchKpiCard label="Total Branches" value={String(total)} hint="InTalksAI network" accent="blue" icon={Building2} />
        <BranchKpiCard label="Active Branches" value={String(active)} hint="operating today" accent="green" icon={MapPin} />
        <BranchKpiCard
          label="Branches Needing Attention"
          value={String(attention)}
          hint="below recovery plan"
          accent="orange"
          icon={TriangleAlert}
        />
        <BranchKpiCard label="Total Branch Managers" value={String(managers)} hint="one per branch" accent="purple" icon={UserRound} />
      </div>

      <Card>
        <div className="flex flex-col gap-2 px-5 pt-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-display text-[19px] font-semibold text-slate-900">Branch directory</h2>
            <p className="mt-1 text-[15px] leading-6 text-slate-500">
              Search, filter, sort and page through the live demo book
            </p>
          </div>
        </div>
        <div className="branch-directory-table [&_table]:text-[15px] [&_thead]:text-[14px] [&_th]:text-[14px] [&_th]:font-semibold [&_tbody_td]:text-[15px] [&_.border-t.border-slate-100]:text-[15px] [&_.border-t.border-slate-100_button]:text-[15px] [&_.border-t.border-slate-100_button]:px-3 [&_.border-t.border-slate-100_button]:py-1.5">
          <DataTable
            key={`${query}-${location}-${status}`}
            columns={columns}
            rows={filtered}
            rowKey={(row) => row.id}
            pageSize={8}
          />
        </div>
      </Card>

      <Drawer
        open={Boolean(selected)}
        title={selected ? selected.city : 'Branch'}
        subtitle={selected ? `${selected.id} · ${selected.location}` : undefined}
        onClose={() => setSelected(null)}
        footer={
          selected ? (
            <>
              <Button variant="secondary" className="text-[15px]" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button
                className="text-[15px]"
                onClick={() => {
                  notify({
                    title: 'Note sent',
                    description: `A demo briefing was queued to ${selected.manager}.`,
                    tone: 'success',
                  })
                  setSelected(null)
                }}
              >
                Message manager
              </Button>
            </>
          ) : null
        }
      >
        {selected ? <BranchDetails branch={selected} /> : null}
      </Drawer>

      <Modal
        open={addOpen}
        title="Add Branch"
        onClose={() => setAddOpen(false)}
        footer={
          <>
            <Button variant="secondary" className="text-[15px]" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button className="text-[15px]" onClick={createBranch}>
              Save demo branch
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Branch name">
            <input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="e.g. Karur – Town Hall"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-[15px] outline-none focus:border-brand-500"
            />
          </Field>
          <Field label="City">
            <input
              value={newCity}
              onChange={(event) => setNewCity(event.target.value)}
              placeholder="Karur"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-[15px] outline-none focus:border-brand-500"
            />
          </Field>
          <Field label="Location">
            <Select
              value={newLocation}
              onChange={(value) => setNewLocation(value as BranchLocation)}
              options={[
                { value: 'Tamil Nadu', label: 'Tamil Nadu' },
                { value: 'Karnataka', label: 'Karnataka' },
              ]}
            />
          </Field>
          <Field label="Branch manager">
            <input
              value={newManager}
              onChange={(event) => setNewManager(event.target.value)}
              placeholder="Manager name"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-[15px] outline-none focus:border-brand-500"
            />
          </Field>
          <p className="text-[13px] leading-5 text-slate-500">Saved only in this browser session. No backend is called.</p>
        </div>
      </Modal>
    </div>
  )
}

function BranchDetails({ branch }: { branch: Branch }) {
  return (
    <div className="space-y-6">
      <section>
        <h3 className="mb-3 text-[14px] font-semibold tracking-[0.12em] text-slate-500 uppercase">Branch information</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Info label="Address" value={branch.address} />
          <Info label="Phone" value={branch.phone} />
          <Info label="Opened" value={formatDate(branch.openedOn)} />
          <Info label="Group loans" value={String(branch.groupLoans)} />
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-[14px] font-semibold tracking-[0.12em] text-slate-500 uppercase">Manager details</h3>
        <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
          <p className="font-display text-[17px] font-semibold text-slate-900">{branch.manager}</p>
          <p className="mt-1 text-[15px] text-slate-600">{branch.managerTenure} · {branch.managerEmail}</p>
          <p className="mt-1 text-[15px] text-slate-600">{branch.managerPhone}</p>
        </div>
      </section>

      <section>
        <h3 className="mb-3 flex items-center gap-2 text-[14px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
          <Users size={18} /> Staff list
        </h3>
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100">
          {branch.staff.map((member) => (
            <div key={member.id} className="flex items-center justify-between px-4 py-3.5 text-[15px]">
              <div>
                <p className="font-medium text-slate-800">{member.name}</p>
                <p className="mt-0.5 text-[13px] text-slate-500">{member.role}</p>
              </div>
              <Badge tone={statusTone(member.shift)} className="text-[13px]">
                {member.shift}
              </Badge>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[13px] text-slate-500">{branch.staffCount} people on the roster · showing floor leads</p>
      </section>

      <section>
        <h3 className="mb-3 text-[14px] font-semibold tracking-[0.12em] text-slate-500 uppercase">Collection statistics</h3>
        <div className="grid grid-cols-3 gap-3">
          <Info label="Today" value={formatINR(branch.collectionToday, true)} />
          <Info label="Pending" value={formatINR(branch.pendingCollection, true)} />
          <Info label="Performance" value={`${branch.performance}%`} />
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-[14px] font-semibold tracking-[0.12em] text-slate-500 uppercase">Monthly performance</h3>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={branch.monthly}>
              <CartesianGrid stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14 }} formatter={(value) => [`₹${value}L`, '']} />
              <Bar dataKey="collected" name="Collected" fill="#1d6fe9" radius={[6, 6, 0, 0]} barSize={18} />
              <Line type="monotone" dataKey="target" name="Target" stroke="#F59E0B" strokeWidth={2} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-[14px] font-semibold tracking-[0.12em] text-slate-500 uppercase">Pending tasks</h3>
        <div className="space-y-2">
          {branch.pendingTasks.map((task) => (
            <div
              key={task.label}
              className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-[15px]"
            >
              <span className="text-slate-600">{task.label}</span>
              <span className="font-semibold text-slate-900">{task.count}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

const branchKpiAccents = {
  blue: 'bg-blue-50 text-brand-600',
  cyan: 'bg-cyan-50 text-cyan-600',
  green: 'bg-emerald-50 text-emerald-600',
  purple: 'bg-violet-50 text-violet-600',
  orange: 'bg-amber-50 text-amber-600',
}

const branchKpiTints = {
  blue: 'border-blue-100',
  cyan: 'border-cyan-100',
  green: 'border-emerald-100',
  purple: 'border-violet-100',
  orange: 'border-amber-100',
}

function BranchKpiCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'blue',
}: {
  label: string
  value: string
  hint?: string
  icon: LucideIcon
  accent?: keyof typeof branchKpiAccents
}) {
  return (
    <Card className={cn('border p-5', branchKpiTints[accent])}>
      <div className="flex items-start justify-between gap-3">
        <div className={cn('flex h-11 w-11 items-center justify-center rounded-2xl', branchKpiAccents[accent])}>
          <Icon size={22} />
        </div>
      </div>
      <p className="mt-4 text-[15px] font-medium text-slate-500">{label}</p>
      <p className="font-display mt-1 text-[30px] font-bold leading-none tracking-tight text-slate-900">{value}</p>
      {hint ? <p className="mt-1.5 text-[13px] leading-5 text-slate-500">{hint}</p> : null}
    </Card>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 px-3 py-2.5">
      <p className="text-[13px] text-slate-500">{label}</p>
      <p className="mt-0.5 text-[15px] font-semibold text-slate-800">{value}</p>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-[15px]">
      <span className="mb-1.5 block font-medium text-slate-700">{label}</span>
      {children}
    </label>
  )
}
