import { Banknote, Download, FileSpreadsheet, Percent, Printer, Target, Wallet } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { Drawer } from '../components/ui/Drawer'
import { PageHeader } from '../components/ui/PageHeader'
import { Select } from '../components/ui/Select'
import { StatCard } from '../components/ui/StatCard'
import { useDemo } from '../context/DemoContext'
import {
  branchCollections,
  monthlyCollections,
  paymentStatusMix,
  reportBranches,
  reportCategories,
  reportDetailRows,
  reportKpis,
  weeklyTarget,
} from '../data/reports'

export function Reports() {
  const { notify } = useDemo()
  const [range, setRange] = useState<'today' | 'week' | 'mtd' | 'qtd'>('mtd')
  const [branch, setBranch] = useState('all')
  const [category, setCategory] = useState('all')
  const [selected, setSelected] = useState<(typeof reportCategories)[number] | null>(null)

  const kpis = reportKpis[range]
  const filteredReports = useMemo(() => {
    return reportCategories.filter((item) => category === 'all' || item.id === category)
  }, [category])

  const branchChart =
    branch === 'all' ? branchCollections : branchCollections.filter((item) => item.branch === branch)

  const exportCsv = (name: string) => {
    const lines = [
      'month,collected_cr,target_cr,disbursed_cr',
      ...monthlyCollections.map((row) => `${row.month},${row.collected},${row.target},${row.disbursed}`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${name.toLowerCase().replace(/\s+/g, '-')}-demo.csv`
    link.click()
    URL.revokeObjectURL(url)
    notify({
      title: 'Mock CSV exported',
      description: `${name} downloaded from static data. No warehouse was queried.`,
      tone: 'success',
    })
  }

  const printReport = () => {
    notify({
      title: 'Print dialog',
      description: 'Use the browser print sheet. This is a frontend-only demo.',
      tone: 'info',
    })
    window.print()
  }

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        subtitle="MIS packs and charts from the InTalksAI demo ledger."
        actions={
          <>
            <Select
              value={range}
              onChange={(value) => setRange(value as typeof range)}
              options={[
                { value: 'today', label: 'Today' },
                { value: 'week', label: 'This week' },
                { value: 'mtd', label: 'This month' },
                { value: 'qtd', label: 'This quarter' },
              ]}
            />
            <Select
              value={branch}
              onChange={setBranch}
              options={[
                { value: 'all', label: 'All branches' },
                ...reportBranches.map((item) => ({ value: item, label: item })),
              ]}
            />
            <Button variant="secondary" onClick={printReport}>
              <Printer size={16} />
              Print
            </Button>
            <Button onClick={() => exportCsv('intalksai-mis')}>
              <Download size={16} />
              Export CSV
            </Button>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Collection This Month" value={kpis.collections} hint={range.toUpperCase()} accent="green" icon={Wallet} />
        <StatCard label="Total Loan Disbursements" value={kpis.disbursements} hint="sanctioned and released" accent="blue" icon={Banknote} />
        <StatCard label="Collection Efficiency" value={kpis.efficiency} hint="collected / demand" accent="cyan" icon={Percent} />
        <StatCard label="Outstanding Amount" value={kpis.outstanding} hint="open EMI book" accent="orange" icon={Target} />
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <Select
          value={category}
          onChange={setCategory}
          options={[
            { value: 'all', label: 'All report categories' },
            ...reportCategories.map((item) => ({ value: item.id, label: item.name })),
          ]}
        />
      </div>

      {filteredReports.length === 0 ? (
        <Card className="mt-4 py-10 text-center text-sm text-slate-500">No reports in this category.</Card>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredReports.map((report) => (
            <Card key={report.id} className="p-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <FileSpreadsheet size={18} />
              </div>
              <h3 className="font-display text-[17px] font-semibold">{report.name}</h3>
              <p className="mt-1 text-sm text-slate-500">
                {report.owner} · {report.cadence}
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-600">{report.summary}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="soft" onClick={() => setSelected(report)}>
                  View details
                </Button>
                <Button variant="secondary" onClick={() => exportCsv(report.name)}>
                  <Download size={15} />
                  CSV
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Monthly collections" subtitle="₹ Cr collected against plan" />
          <div className="h-64 px-2 pt-2 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyCollections}>
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14 }} />
                <Legend wrapperStyle={{ fontSize: 14, paddingTop: 8 }} />
                <Line type="monotone" dataKey="collected" name="Collected" stroke="#1d6fe9" strokeWidth={2.4} />
                <Line type="monotone" dataKey="target" name="Target" stroke="#F59E0B" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Branch-wise collection comparison" subtitle="₹ L this month vs target" />
          <div className="h-80 px-2 pt-2 pb-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchChart}>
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
                <Legend wrapperStyle={{ fontSize: 14, paddingTop: 8 }} />
                <Bar dataKey="target" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="collected" fill="#06b6d4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Loan disbursement trends" subtitle="₹ Cr released" />
          <div className="h-56 px-2 pt-2 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyCollections}>
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14 }} />
                <Line type="monotone" dataKey="disbursed" stroke="#7c5cfc" strokeWidth={2.4} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Payment status distribution" subtitle="Share of the demo EMI book" />
          <div className="h-44 px-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={paymentStatusMix} dataKey="value" innerRadius={40} outerRadius={62} paddingAngle={3}>
                  {paymentStatusMix.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14 }} formatter={(value) => [`${value}%`, 'Share']} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1 px-5 pb-4">
            {paymentStatusMix.map((item) => (
              <div key={item.name} className="flex justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
                  {item.name}
                </span>
                <span className="font-semibold">{item.value}%</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title="Collection target vs achievement" subtitle="₹ L by week" />
          <div className="h-56 px-2 pt-2 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={weeklyTarget}>
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="week" tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 14 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 14 }} />
                <Bar dataKey="collected" fill="#1d6fe9" radius={[6, 6, 0, 0]} barSize={22} />
                <Line type="monotone" dataKey="target" stroke="#F59E0B" strokeWidth={2.4} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Drawer
        open={Boolean(selected)}
        title={selected ? selected.name : 'Report'}
        subtitle={selected ? `${selected.owner} · ${selected.cadence}` : undefined}
        onClose={() => setSelected(null)}
        footer={
          selected ? (
            <>
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button variant="secondary" onClick={printReport}>
                <Printer size={15} /> Print
              </Button>
              <Button onClick={() => exportCsv(selected.name)}>
                <Download size={15} /> CSV
              </Button>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4">
            <p className="text-sm leading-6 text-slate-600">{selected.summary}</p>
            <p className="text-xs text-slate-400">
              Range {range.toUpperCase()}
              {branch !== 'all' ? ` · ${branch}` : ''} · static demo extract
            </p>
            <div className="overflow-hidden rounded-2xl border border-slate-100">
              <table className="min-w-full text-left text-[15px]">
                <thead className="bg-slate-50 text-[13px] tracking-wide text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Metric</th>
                    <th className="px-4 py-3 font-semibold">Value</th>
                    <th className="px-4 py-3 font-semibold">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(reportDetailRows[selected.id] ?? []).map((row) => (
                    <tr key={row.label}>
                      <td className="px-4 py-3.5 font-medium">{row.label}</td>
                      <td className="px-4 py-3.5 font-semibold">{row.value}</td>
                      <td className="px-4 py-3.5 text-slate-500">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  )
}
