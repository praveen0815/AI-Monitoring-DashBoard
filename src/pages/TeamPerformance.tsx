import { Briefcase, Medal, UserCheck, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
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
import { monthlyCollectionComparison, teamBranches, teamMembers } from '../data/team'
import { formatDate, formatINR, formatNumber } from '../lib/format'
import type { Designation, TeamMember } from '../types'

export function TeamPerformance() {
  const [query, setQuery] = useState('')
  const [branch, setBranch] = useState('all')
  const [designation, setDesignation] = useState<'all' | Designation>('all')
  const [selected, setSelected] = useState<TeamMember | null>(null)
  const [tab, setTab] = useState<'details' | 'tasks'>('details')

  const filtered = useMemo(() => {
    return teamMembers.filter((member) => {
      const haystack = `${member.id} ${member.name} ${member.designation} ${member.branch}`.toLowerCase()
      return (
        haystack.includes(query.toLowerCase()) &&
        (branch === 'all' || member.branch === branch) &&
        (designation === 'all' || member.designation === designation)
      )
    })
  }, [branch, designation, query])

  const topAgents = [...filtered]
    .filter((member) => member.designation === 'Collection Agent')
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)

  const leaderboard = [...filtered].sort((a, b) => b.score - a.score)

  const branchPerf = Object.values(
    filtered.reduce<Record<string, { branch: string; collected: number; score: number; count: number }>>(
      (acc, member) => {
        const current = acc[member.branch] ?? { branch: member.branch, collected: 0, score: 0, count: 0 }
        current.collected += member.collected
        current.score += member.score
        current.count += 1
        acc[member.branch] = current
        return acc
      },
      {},
    ),
  ).map((item) => ({
    branch: item.branch,
    collected: Math.round(item.collected / 1_00_000),
    score: Math.round(item.score / item.count),
  }))

  const taskBars = filtered.slice(0, 8).map((member) => ({
    name: member.name.split(' ')[0],
    assigned: member.assignedTasks,
    completed: member.completedTasks,
  }))

  const columns: Column<TeamMember>[] = [
    {
      key: 'id',
      header: 'Employee ID',
      sortable: true,
      sortValue: (row) => row.id,
      render: (row) => <span className="font-semibold">{row.id}</span>,
    },
    {
      key: 'name',
      header: 'Employee Name',
      sortable: true,
      sortValue: (row) => row.name,
      render: (row) => row.name,
    },
    {
      key: 'designation',
      header: 'Designation',
      sortable: true,
      sortValue: (row) => row.designation,
      render: (row) => row.designation,
    },
    {
      key: 'branch',
      header: 'Branch',
      sortable: true,
      sortValue: (row) => row.branch,
      render: (row) => row.branch,
    },
    {
      key: 'assigned',
      header: 'Assigned Tasks',
      sortable: true,
      sortValue: (row) => row.assignedTasks,
      render: (row) => row.assignedTasks,
    },
    {
      key: 'completed',
      header: 'Completed Tasks',
      sortable: true,
      sortValue: (row) => row.completedTasks,
      render: (row) => row.completedTasks,
    },
    {
      key: 'collected',
      header: 'Collection Amount',
      sortable: true,
      sortValue: (row) => row.collected,
      render: (row) => <span className="font-semibold text-emerald-700">{formatINR(row.collected, true)}</span>,
    },
    {
      key: 'score',
      header: 'Performance Score',
      sortable: true,
      sortValue: (row) => row.score,
      render: (row) => (
        <div className="min-w-[100px]">
          <div className="mb-1 text-xs font-semibold">{row.score}</div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className={row.score >= 85 ? 'h-full bg-emerald-500' : row.score >= 75 ? 'h-full bg-amber-500' : 'h-full bg-rose-500'}
              style={{ width: `${row.score}%` }}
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
      render: (row) => <Badge tone={statusTone(row.status)}>{row.status}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      render: (row) => (
        <div className="flex gap-1">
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
              setTab('tasks')
              setSelected(row)
            }}
          >
            Tasks
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Team Performance"
        subtitle="Monitor employees, collection outcomes and task completion across InTalksAI branches."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Employees" value="85" hint="full roster" accent="blue" icon={Users} />
        <StatCard label="Collection Agents" value="48" hint="recovery floor" accent="cyan" icon={Briefcase} />
        <StatCard label="Branch Managers" value="12" hint="one per branch" accent="purple" icon={Medal} />
        <StatCard label="Active Staff" value="79" hint="on duty today" accent="green" icon={UserCheck} />
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Search employees" className="w-64" />
        <Select
          value={branch}
          onChange={setBranch}
          options={[{ value: 'all', label: 'All branches' }, ...teamBranches.map((item) => ({ value: item, label: item }))]}
        />
        <Select
          value={designation}
          onChange={(value) => setDesignation(value as 'all' | Designation)}
          options={[
            { value: 'all', label: 'All designations' },
            { value: 'Collection Agent', label: 'Collection Agent' },
            { value: 'Branch Manager', label: 'Branch Manager' },
            { value: 'Field Executive', label: 'Field Executive' },
            { value: 'Credit Officer', label: 'Credit Officer' },
          ]}
        />
      </div>

      <Card className="mt-5">
        <CardHeader title="Team directory" subtitle="Search, filter, sort and open an employee file" />
        <DataTable
          key={`${query}-${branch}-${designation}`}
          columns={columns}
          rows={filtered}
          rowKey={(row) => row.id}
          pageSize={8}
        />
      </Card>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Top performing agents" subtitle="Highest scores among collection agents" />
          <ul className="divide-y divide-slate-100">
            {topAgents.length === 0 ? (
              <li className="px-5 py-8 text-center text-sm text-slate-500">No agents in this filter.</li>
            ) : (
              topAgents.map((agent, index) => (
                <li key={agent.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      #{index + 1} {agent.name}
                    </p>
                    <p className="text-xs text-slate-400">{agent.branch}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-emerald-700">{formatINR(agent.collected, true)}</p>
                    <p className="text-xs text-slate-500">Score {agent.score}</p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Branch-wise team performance" subtitle="Collections in ₹ L for the current filter" />
          <div className="h-80 px-2 pt-2 pb-2">
            {branchPerf.length === 0 ? (
              <p className="px-5 py-16 text-center text-sm text-slate-500">No branches to chart.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={branchPerf}>
                  <CartesianGrid stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="branch"
                    tick={{ fill: '#64748b', fontSize: 13 }}
                    interval={0}
                    angle={-28}
                    textAnchor="end"
                    height={62}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14 }} />
                  <Bar dataKey="collected" name="Collected ₹ L" fill="#1d6fe9" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Monthly collection comparison" subtitle="₹ Cr · current year vs last year" />
          <div className="h-80 px-2 pt-2 pb-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyCollectionComparison}>
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14 }} />
                <Legend wrapperStyle={{ fontSize: 14, paddingTop: 8 }} />
                <Line type="monotone" dataKey="current" name="FY 2026" stroke="#1d6fe9" strokeWidth={2.4} />
                <Line type="monotone" dataKey="last" name="FY 2025" stroke="#94a3b8" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Employee task completion" subtitle="Assigned vs completed in the current view" />
          <div className="h-80 px-2 pt-2 pb-2">
            {taskBars.length === 0 ? (
              <p className="px-5 py-16 text-center text-sm text-slate-500">No employees to chart.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={taskBars}>
                  <CartesianGrid stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#64748b', fontSize: 13 }}
                    interval={0}
                    angle={-32}
                    textAnchor="end"
                    height={72}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14 }} />
                  <Legend wrapperStyle={{ fontSize: 14, paddingTop: 8 }} />
                  <Bar dataKey="assigned" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="completed" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader title="Agent performance leaderboard" subtitle="Ranked by score for the current filters" />
        <div className="overflow-x-auto">
          {leaderboard.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">No employees match this view.</p>
          ) : (
            <table className="min-w-full text-left text-[15px]">
              <thead className="border-y border-slate-100 bg-slate-50/80 text-[13px] tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Rank</th>
                  <th className="px-5 py-3.5 font-semibold">Employee</th>
                  <th className="px-5 py-3.5 font-semibold">Branch</th>
                  <th className="px-5 py-3.5 font-semibold">Score</th>
                  <th className="px-5 py-3.5 font-semibold">Collections</th>
                  <th className="px-5 py-3.5 font-semibold">Tasks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaderboard.map((row, index) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-semibold">#{index + 1}</td>
                    <td className="px-5 py-4">
                      <span className="text-[15px] font-medium text-slate-900">{row.name}</span>
                      <span className="ml-2 text-[13px] text-slate-400">{row.designation}</span>
                    </td>
                    <td className="px-5 py-4 text-[15px]">{row.branch}</td>
                    <td className="px-5 py-4 font-semibold">{row.score}</td>
                    <td className="px-5 py-4">{formatINR(row.collected, true)}</td>
                    <td className="px-5 py-4">
                      {row.completedTasks}/{row.assignedTasks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      <Drawer
        open={Boolean(selected)}
        title={selected ? selected.name : 'Employee'}
        subtitle={selected ? `${selected.id} · ${selected.designation}` : undefined}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <div>
            <div className="mb-4 flex gap-2">
              <Button variant={tab === 'details' ? 'primary' : 'secondary'} onClick={() => setTab('details')}>
                Employee details
              </Button>
              <Button variant={tab === 'tasks' ? 'primary' : 'secondary'} onClick={() => setTab('tasks')}>
                Assigned tasks
              </Button>
            </div>
            {tab === 'details' ? (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Info label="Branch" value={selected.branch} />
                  <Info label="Status" value={selected.status} />
                  <Info label="Phone" value={selected.phone} />
                  <Info label="Email" value={selected.email} />
                  <Info label="Joined" value={formatDate(selected.joinedOn)} />
                  <Info label="Collections" value={formatINR(selected.collected, true)} />
                </div>
                <p className="text-sm text-slate-500">
                  Performance score <span className="font-semibold text-slate-800">{selected.score}</span> ·{' '}
                  {formatNumber(selected.completedTasks)} of {formatNumber(selected.assignedTasks)} tasks closed.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100">
                {selected.tasks.map((task) => (
                  <div key={task.id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <span className="font-medium text-slate-800">{task.title}</span>
                    <Badge tone={statusTone(task.status)}>{task.status}</Badge>
                  </div>
                ))}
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
