import { useMemo, useState } from 'react'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { Select } from '../components/ui/Select'
import { useDemo } from '../context/DemoContext'
import { branchesSeed } from '../data/branches'
import { cn } from '../lib/cn'
import type { NotificationKind } from '../types'

const sections = [
  'Profile Settings',
  'Company Information',
  'Branch Configuration',
  'Notification Preferences',
  'Appearance Settings',
] as const

const alertChannels: { id: NotificationKind; hint: string }[] = [
  { id: 'Collection Alerts', hint: 'Broken PTPs, overdue EMI and pending book.' },
  { id: 'Pending Loan Approvals', hint: 'KYC gaps and files waiting dual approval.' },
  { id: 'Agent Task Updates', hint: 'Call outcomes and task completions.' },
  { id: 'Branch Performance Alerts', hint: 'PAR 30, target slippage and watch-list branches.' },
  { id: 'System Notifications', hint: 'MIS packs and demo environment notices.' },
]

const inputClass =
  'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-base outline-none focus:border-brand-500'

export function Settings() {
  const { notify } = useDemo()
  const [tab, setTab] = useState<(typeof sections)[number]>('Profile Settings')

  const [displayName, setDisplayName] = useState('Chairman')
  const [role, setRole] = useState('Chairman / MD / CTO')
  const [email, setEmail] = useState('chairman@grouploan.in')
  const [phone, setPhone] = useState('+91 98400 11001')
  const [desk, setDesk] = useState('Chennai – Anna Nagar HQ')

  const [legalName, setLegalName] = useState('GroupLoan NBFC Private Limited')
  const [brand, setBrand] = useState('GroupLoan')
  const [cin, setCin] = useState('U65929TN2018PTC126401')
  const [gstin, setGstin] = useState('33AAGCGL1234F1Z9')
  const [office, setOffice] = useState('Anna Nagar, Chennai, Tamil Nadu 600040')
  const [support, setSupport] = useState('ops@grouploan.in')

  const [hq, setHq] = useState(branchesSeed[0]?.id ?? '')
  const [openTime, setOpenTime] = useState('09:30')
  const [closeTime, setCloseTime] = useState('18:30')
  const [cutoff, setCutoff] = useState('20:00')
  const [weekendCollections, setWeekendCollections] = useState(true)
  const [activeBranches, setActiveBranches] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(branchesSeed.map((branch) => [branch.id, branch.status !== 'Inactive'])),
  )

  const [prefs, setPrefs] = useState<Record<NotificationKind, boolean>>({
    'Collection Alerts': true,
    'Pending Loan Approvals': true,
    'Agent Task Updates': true,
    'Branch Performance Alerts': true,
    'System Notifications': false,
  })
  const [emailDigest, setEmailDigest] = useState(true)
  const [smsAlerts, setSmsAlerts] = useState(false)
  const [inApp, setInApp] = useState(true)

  const [density, setDensity] = useState('comfortable')
  const [dateFormat, setDateFormat] = useState('dd MMM yyyy')
  const [currency, setCurrency] = useState('INR')
  const [canvas, setCanvas] = useState('light')

  const enabledBranchCount = useMemo(
    () => Object.values(activeBranches).filter(Boolean).length,
    [activeBranches],
  )

  const save = () =>
    notify({
      title: 'Settings saved',
      description: `${tab} stays in this browser session. Nothing is written to a server.`,
      tone: 'success',
    })

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Profile, company, branch and appearance controls for the GroupLoan demo tenant."
        actions={<Button onClick={save}>Save changes</Button>}
      />

      <p className="mb-5 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Frontend demo only. These forms update local React state. There is no authentication, account
        management, or server-side settings.
      </p>

      <div className="mb-5 flex flex-wrap gap-2">
        {sections.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={
              tab === item
                ? 'rounded-full bg-navy-900 px-4 py-2 text-[15px] font-semibold text-white'
                : 'rounded-full bg-white px-4 py-2 text-[15px] font-medium text-slate-600 ring-1 ring-slate-200'
            }
          >
            {item}
          </button>
        ))}
      </div>

      {tab === 'Profile Settings' ? (
        <Card className="max-w-3xl p-6">
          <h3 className="font-display text-xl font-semibold text-slate-900">Chairman profile</h3>
          <p className="mt-0.5 mb-5 text-sm text-slate-500">Display details used in the header for this session.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Display name">
              <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} className={inputClass} />
            </Field>
            <Field label="Role">
              <Select
                value={role}
                onChange={setRole}
                className="w-full"
                options={[
                  { value: 'Chairman / MD / CTO', label: 'Chairman / MD / CTO' },
                  { value: 'Branch Manager', label: 'Branch Manager' },
                  { value: 'Staff', label: 'Staff' },
                  { value: 'Collection Agent', label: 'Collection Agent' },
                ]}
              />
            </Field>
            <Field label="Work email">
              <input value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />
            </Field>
            <Field label="Mobile">
              <input value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} />
            </Field>
            <Field label="Home desk">
              <input value={desk} onChange={(event) => setDesk(event.target.value)} className={inputClass} />
            </Field>
          </div>
        </Card>
      ) : null}

      {tab === 'Company Information' ? (
        <Card className="max-w-3xl p-6">
          <h3 className="font-display text-xl font-semibold text-slate-900">GroupLoan entity</h3>
          <p className="mt-0.5 mb-5 text-sm text-slate-500">Legal and brand fields for board-pack screenshots.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Legal name">
              <input value={legalName} onChange={(event) => setLegalName(event.target.value)} className={inputClass} />
            </Field>
            <Field label="Brand">
              <input value={brand} onChange={(event) => setBrand(event.target.value)} className={inputClass} />
            </Field>
            <Field label="CIN">
              <input value={cin} onChange={(event) => setCin(event.target.value)} className={inputClass} />
            </Field>
            <Field label="GSTIN">
              <input value={gstin} onChange={(event) => setGstin(event.target.value)} className={inputClass} />
            </Field>
            <Field label="Registered office">
              <input value={office} onChange={(event) => setOffice(event.target.value)} className={inputClass} />
            </Field>
            <Field label="Ops mailbox">
              <input value={support} onChange={(event) => setSupport(event.target.value)} className={inputClass} />
            </Field>
          </div>
        </Card>
      ) : null}

      {tab === 'Branch Configuration' ? (
        <div className="grid gap-4 xl:grid-cols-5">
          <Card className="p-6 xl:col-span-2">
            <h3 className="font-display text-xl font-semibold text-slate-900">Network defaults</h3>
            <p className="mt-0.5 mb-5 text-sm text-slate-500">
              {enabledBranchCount} of {branchesSeed.length} branches included in this demo MIS.
            </p>
            <div className="space-y-4">
              <Field label="Headquarters">
                <Select
                  value={hq}
                  onChange={setHq}
                  className="w-full"
                  options={branchesSeed.map((branch) => ({ value: branch.id, label: branch.name }))}
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Opens">
                  <input type="time" value={openTime} onChange={(event) => setOpenTime(event.target.value)} className={inputClass} />
                </Field>
                <Field label="Closes">
                  <input type="time" value={closeTime} onChange={(event) => setCloseTime(event.target.value)} className={inputClass} />
                </Field>
              </div>
              <Field label="Collection cutoff">
                <input type="time" value={cutoff} onChange={(event) => setCutoff(event.target.value)} className={inputClass} />
              </Field>
              <Toggle
                label="Weekend collections"
                hint="Saturday field visits stay on the mock roster."
                checked={weekendCollections}
                onChange={setWeekendCollections}
              />
            </div>
          </Card>
          <Card className="xl:col-span-3">
            <CardHeader title="Active branches" subtitle="Toggle inclusion in demo scorecards. Inactive rows stay in the directory." />
            <ul className="mt-2 divide-y divide-slate-100">
              {branchesSeed.map((branch) => (
                <li key={branch.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{branch.name}</p>
                    <p className="text-xs text-slate-400">
                      {branch.manager} · {branch.status}
                    </p>
                  </div>
                  <Toggle
                    compact
                    label={`Include ${branch.name}`}
                    checked={activeBranches[branch.id] ?? false}
                    onChange={(value) => setActiveBranches((current) => ({ ...current, [branch.id]: value }))}
                  />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : null}

      {tab === 'Notification Preferences' ? (
        <Card className="max-w-3xl p-6">
          <h3 className="font-display text-xl font-semibold text-slate-900">Inbox channels</h3>
          <p className="mt-0.5 mb-5 text-sm text-slate-500">Choose which demo categories land in the Notifications tray.</p>
          <div className="space-y-2">
            {alertChannels.map((item) => (
              <Toggle
                key={item.id}
                label={item.id}
                hint={item.hint}
                checked={prefs[item.id]}
                onChange={(value) => setPrefs((current) => ({ ...current, [item.id]: value }))}
              />
            ))}
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            <Toggle label="Email digest" checked={emailDigest} onChange={setEmailDigest} />
            <Toggle label="SMS alerts" checked={smsAlerts} onChange={setSmsAlerts} />
            <Toggle label="In-app tray" checked={inApp} onChange={setInApp} />
          </div>
        </Card>
      ) : null}

      {tab === 'Appearance Settings' ? (
        <Card className="max-w-3xl space-y-4 p-6">
          <h3 className="font-display text-xl font-semibold text-slate-900">Workspace look</h3>
          <p className="text-sm text-slate-500">
            Density and formats apply in this session only. The navy sidebar and light canvas stay as the product look.
          </p>
          <Field label="Canvas">
            <Select
              value={canvas}
              onChange={setCanvas}
              options={[
                { value: 'light', label: 'Light canvas (default)' },
                { value: 'contrast', label: 'High contrast cards' },
              ]}
            />
          </Field>
          <Field label="Table density">
            <Select
              value={density}
              onChange={setDensity}
              options={[
                { value: 'comfortable', label: 'Comfortable' },
                { value: 'compact', label: 'Compact' },
              ]}
            />
          </Field>
          <Field label="Date format">
            <Select
              value={dateFormat}
              onChange={setDateFormat}
              options={[
                { value: 'dd MMM yyyy', label: '24 Nov 2026' },
                { value: 'dd/MM/yyyy', label: '24/11/2026' },
                { value: 'yyyy-MM-dd', label: '2026-11-24' },
              ]}
            />
          </Field>
          <Field label="Currency">
            <Select
              value={currency}
              onChange={setCurrency}
              options={[
                { value: 'INR', label: 'INR (₹)' },
                { value: 'INR compact', label: 'INR compact (₹ L / Cr)' },
              ]}
            />
          </Field>
        </Card>
      ) : null}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      {children}
    </label>
  )
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
  compact = false,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (value: boolean) => void
  compact?: boolean
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        'flex items-center gap-3 text-left',
        compact ? 'shrink-0' : 'w-full justify-between rounded-xl border border-slate-100 px-3 py-3',
      )}
    >
      {compact ? (
        <span className="sr-only">{label}</span>
      ) : (
        <span>
          <span className="block text-sm font-medium text-slate-700">{label}</span>
          {hint ? <span className="block text-xs text-slate-400">{hint}</span> : null}
        </span>
      )}
      <span className={cn('h-6 w-11 shrink-0 rounded-full p-0.5', checked ? 'bg-brand-600' : 'bg-slate-200')}>
        <span className={cn('block h-5 w-5 rounded-full bg-white', checked && 'ml-auto')} />
      </span>
    </button>
  )
}
