import {
  Building2,
  ClipboardList,
  FileCheck2,
  IndianRupee,
  PhoneCall,
  Users,
  Wallet,
  WalletCards,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge, statusTone } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { Select } from '../components/ui/Select'
import { StatCard } from '../components/ui/StatCard'
import { useDemo } from '../context/DemoContext'
import {
  branchSummary,
  executiveKpisByPeriod,
  pendingTasks,
  weeklyCollectionsByPeriod,
} from '../data/dashboard'

const taskIcons = {
  collections: Wallet,
  approvals: FileCheck2,
  followups: PhoneCall,
  reports: ClipboardList,
}

const taskTones = {
  orange: 'bg-amber-50 text-amber-600',
  blue: 'bg-blue-50 text-brand-600',
  purple: 'bg-violet-50 text-violet-600',
  cyan: 'bg-cyan-50 text-cyan-600',
}

export function ExecutiveDashboard() {
  const { period, notify } = useDemo()
  const navigate = useNavigate()
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortKey, setSortKey] = useState<'name' | 'status'>('name')

  const kpis = executiveKpisByPeriod[period as keyof typeof executiveKpisByPeriod] ?? executiveKpisByPeriod.today
  const weekly = weeklyCollectionsByPeriod[period as keyof typeof weeklyCollectionsByPeriod] ?? weeklyCollectionsByPeriod.mtd

  const branches = useMemo(() => {
    const rows = branchSummary.filter((row) => statusFilter === 'all' || row.teamStatus === statusFilter)
    return [...rows].sort((a, b) => {
      if (sortKey === 'status') return a.teamStatus.localeCompare(b.teamStatus)
      return a.name.localeCompare(b.name)
    })
  }, [sortKey, statusFilter])

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total Branches"
          value={kpis.branches.value}
          trend={kpis.branches.trend}
          hint={kpis.branches.hint}
          accent="blue"
          icon={Building2}
        />
        <StatCard
          label="Collection Agents"
          value={kpis.agents.value}
          trend={kpis.agents.trend}
          hint={kpis.agents.hint}
          accent="cyan"
          icon={Users}
        />
        <StatCard
          label="Group Loans"
          value={kpis.loans.value}
          trend={kpis.loans.trend}
          hint={kpis.loans.hint}
          accent="purple"
          icon={WalletCards}
        />
        <StatCard
          label={period === 'today' ? 'Collections Today' : 'Collections'}
          value={kpis.collected.value}
          trend={kpis.collected.trend}
          hint={kpis.collected.hint}
          accent="green"
          icon={IndianRupee}
        />
        <StatCard
          label="Pending Collection"
          value={kpis.pending.value}
          trend={kpis.pending.trend}
          trendPositive
          hint={kpis.pending.hint}
          accent="orange"
          icon={Wallet}
        />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Overall Performance"
            subtitle="Weekly collections against the recovery target"
            action={
              <Button
                variant="soft"
                onClick={() =>
                  notify({
                    title: 'Performance snapshot',
                    description: 'Week 4 is ahead of target on the selected range.',
                    tone: 'success',
                  })
                }
              >
                View commentary
              </Button>
            }
          />
          <div className="h-80 px-2 pt-2 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={weekly}>
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="week" tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14 }}
                  formatter={(value) => [`₹${value}L`, '']}
                />
                <Legend wrapperStyle={{ fontSize: 14, paddingTop: 8 }} />
                <Bar dataKey="collected" name="Collections" fill="#1d6fe9" radius={[8, 8, 0, 0]} barSize={28} />
                <Line
                  type="monotone"
                  dataKey="target"
                  name="Target"
                  stroke="#F59E0B"
                  strokeWidth={2.6}
                  dot={{ r: 4, fill: '#F59E0B' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Pending Tasks" subtitle="Items waiting on operations today" />
          <div className="space-y-3 px-5 py-4">
            {pendingTasks.map((task) => {
              const Icon = taskIcons[task.id as keyof typeof taskIcons]
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => navigate(task.to)}
                  className="flex w-full items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 px-3 py-3 text-left transition hover:border-slate-200 hover:bg-white"
                >
                  <span className="flex items-center gap-3">
                    <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${taskTones[task.accent]}`}>
                      <Icon size={20} />
                    </span>
                    <span>
                      <span className="block text-[15px] font-semibold text-slate-800">{task.label}</span>
                      <span className="text-[13px] text-slate-400">Open workbench</span>
                    </span>
                  </span>
                  <span className="font-display text-xl font-bold text-slate-900">{task.count}</span>
                </button>
              )
            })}
          </div>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader
          title="Branch-wise Summary"
          subtitle="Chennai, Bangalore, Coimbatore and Trichy · today’s book"
          action={
            <div className="flex flex-wrap gap-2">
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: 'all', label: 'All team status' },
                  { value: 'On track', label: 'On track' },
                  { value: 'Watch', label: 'Watch' },
                ]}
              />
              <Select
                value={sortKey}
                onChange={(value) => setSortKey(value as 'name' | 'status')}
                options={[
                  { value: 'name', label: 'Sort by branch' },
                  { value: 'status', label: 'Sort by status' },
                ]}
              />
            </div>
          }
        />
        <div className="overflow-x-auto">
          {branches.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-slate-500">No branches match this status filter.</p>
          ) : (
            <table className="min-w-full text-left text-[15px]">
              <thead className="border-y border-slate-100 bg-slate-50/80 text-[13px] tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Branch Name</th>
                  <th className="px-5 py-3.5 font-semibold">Collections Today</th>
                  <th className="px-5 py-3.5 font-semibold">Pending Amount</th>
                  <th className="px-5 py-3.5 font-semibold">Team Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {branches.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="text-[15px] font-semibold text-slate-900">{row.name}</p>
                      <p className="text-[13px] text-slate-400">
                        {row.id} · {row.agents} agents
                      </p>
                    </td>
                    <td className="px-5 py-4 font-semibold text-emerald-700">{row.collectionsToday}</td>
                    <td className="px-5 py-4 font-semibold text-amber-700">{row.pendingAmount}</td>
                    <td className="px-5 py-4">
                      <Badge tone={statusTone(row.teamStatus)}>{row.teamStatus}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  )
}
