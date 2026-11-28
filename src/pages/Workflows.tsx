import { ArrowDown, ArrowRight, Building2, Crown, Plus, RefreshCw, UserRound, Wallet } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge, statusTone } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { useDemo } from '../context/DemoContext'
import { activitySeed, orgRoles, orgTasksSeed, workflowLoop } from '../data/workflow'
import { cn } from '../lib/cn'
import { formatDate, formatDateTime } from '../lib/format'
import type { OrgRole, OrgTask, OrgTaskStatus, TaskPriority, WorkflowActivity } from '../types'

const roleIcons = {
  'Chairman / MD / CTO': Crown,
  'Branch Manager': Building2,
  Staff: UserRound,
  'Collection Agent': Wallet,
}

const accents = {
  blue: 'bg-blue-50 text-brand-600',
  cyan: 'bg-cyan-50 text-cyan-600',
  purple: 'bg-violet-50 text-violet-600',
  green: 'bg-emerald-50 text-emerald-600',
}

const nextStatus: Record<OrgTaskStatus, OrgTaskStatus> = {
  'Not Started': 'In Progress',
  'In Progress': 'Completed',
  Overdue: 'Completed',
  Completed: 'Not Started',
}

const people: { name: string; role: OrgRole }[] = [
  { name: 'Chairman', role: 'Chairman / MD / CTO' },
  { name: 'MD', role: 'Chairman / MD / CTO' },
  { name: 'Lakshmi Narayanan', role: 'Branch Manager' },
  { name: 'Vignesh Kumar', role: 'Branch Manager' },
  { name: 'Bhuvana S', role: 'Staff' },
  { name: 'Karthik R', role: 'Staff' },
  { name: 'Priya Suresh', role: 'Collection Agent' },
  { name: 'Ananya Gowda', role: 'Collection Agent' },
]

export function Workflows() {
  const { notify } = useDemo()
  const [tasks, setTasks] = useState(orgTasksSeed)
  const [activity, setActivity] = useState(activitySeed)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | OrgRole>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | OrgTaskStatus>('all')
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [assignee, setAssignee] = useState(people[0].name)
  const [priority, setPriority] = useState<TaskPriority>('Medium')
  const [dueDate, setDueDate] = useState('2026-11-28')

  const filtered = useMemo(() => {
    return tasks.filter((task) => {
      const haystack = `${task.id} ${task.title} ${task.assignee}`.toLowerCase()
      return (
        haystack.includes(query.toLowerCase()) &&
        (roleFilter === 'all' || task.role === roleFilter) &&
        (statusFilter === 'all' || task.status === statusFilter)
      )
    })
  }, [query, roleFilter, statusFilter, tasks])

  const completed = tasks.filter((task) => task.status === 'Completed').length
  const progress = Math.round((completed / Math.max(tasks.length, 1)) * 100)

  const log = (text: string) => {
    setActivity((current) => [
      { id: crypto.randomUUID(), at: new Date().toISOString(), text },
      ...current,
    ])
  }

  const assign = () => {
    if (!title.trim()) {
      notify({ title: 'Title required', description: 'Enter a task title for this demo assignment.', tone: 'warning' })
      return
    }
    const person = people.find((item) => item.name === assignee) ?? people[0]
    const next: OrgTask = {
      id: `TSK-${2400 + tasks.length + 1}`,
      title: title.trim(),
      assignee: person.name,
      role: person.role,
      priority,
      dueDate,
      status: 'Not Started',
    }
    setTasks((current) => [next, ...current])
    log(`${person.name} was assigned ${next.id}: ${next.title}`)
    setTitle('')
    setOpen(false)
    notify({ title: 'Task assigned', description: `${next.id} is on the board for this session.`, tone: 'success' })
  }

  const advance = (id: string) => {
    const current = tasks.find((task) => task.id === id)
    if (!current) return
    const status = nextStatus[current.status]
    setTasks((list) => list.map((task) => (task.id === id ? { ...task, status } : task)))
    log(`${current.assignee} moved ${current.id} to ${status}`)
    notify({ title: 'Task updated', description: 'Status changed in local React state.', tone: 'info' })
  }

  return (
    <div>
      <PageHeader
        title="Workflow Management"
        subtitle="Organizational chain from Chairman to Collection Agent, with local task assignment."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus size={16} />
            Assign task
          </Button>
        }
      />

      <Card className="p-5">
        <h3 className="font-display text-xl font-semibold text-slate-900">Role-based workflow</h3>
        <p className="mt-0.5 text-sm text-slate-500">Chairman / MD / CTO → Branch Manager → Staff → Collection Agent</p>
        <div className="mt-5 flex flex-col gap-3 xl:flex-row xl:items-stretch">
          {orgRoles.map((item, index) => {
            const Icon = roleIcons[item.role]
            return (
              <div key={item.role} className="flex flex-1 flex-col xl:flex-row xl:items-stretch">
                <button
                  type="button"
                  onClick={() => setRoleFilter((current) => (current === item.role ? 'all' : item.role))}
                  className={cn(
                    'flex-1 rounded-2xl border p-4 text-left transition',
                    roleFilter === item.role ? 'border-brand-500 bg-brand-50' : 'border-slate-100 bg-white hover:bg-slate-50',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className={cn('flex h-11 w-11 items-center justify-center rounded-2xl', accents[item.accent])}>
                      <Icon size={20} />
                    </div>
                    <Badge tone="neutral">{item.people}</Badge>
                  </div>
                  <h4 className="font-display mt-3 text-[17px] font-semibold text-slate-900">{item.role}</h4>
                  <p className="text-xs text-slate-400">{item.title}</p>
                  <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
                    {item.duties.map((duty) => (
                      <li key={duty}>• {duty}</li>
                    ))}
                  </ul>
                </button>
                {index < orgRoles.length - 1 ? (
                  <div className="flex items-center justify-center py-1 xl:px-2">
                    <ArrowDown className="text-slate-300 xl:hidden" size={18} />
                    <ArrowRight className="hidden text-slate-300 xl:block" size={18} />
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      </Card>

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <h3 className="font-display text-xl font-semibold">Workflow progress</h3>
          <p className="mt-1 text-sm text-slate-500">
            {completed} of {tasks.length} tasks completed in this demo board
          </p>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-800">{progress}% closed</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            {(['Not Started', 'In Progress', 'Completed', 'Overdue'] as OrgTaskStatus[]).map((item) => (
              <div key={item} className="rounded-xl bg-slate-50 px-3 py-2">
                <p className="text-xs text-slate-500">{item}</p>
                <p className="font-display text-xl font-bold">{tasks.filter((task) => task.status === item).length}</p>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="flex items-center gap-2 font-display text-xl font-semibold">
            <RefreshCw size={16} className="text-cyan-600" /> Monitoring loop
          </h3>
          <ol className="mt-4 space-y-3">
            {workflowLoop.map((item, index) => (
              <li key={item.step} className="flex gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-900 text-[13px] font-bold text-white">
                  {index + 1}
                </span>
                <span>
                  <span className="block text-sm font-semibold text-slate-800">{item.step}</span>
                  <span className="text-xs leading-5 text-slate-500">{item.detail}</span>
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader
          title="Task management"
          subtitle="Assign, filter and cycle status. Nothing is persisted off this browser."
          action={
            <div className="flex flex-wrap gap-2">
              <SearchInput value={query} onChange={setQuery} placeholder="Search tasks" className="w-52" />
              <Select
                value={roleFilter}
                onChange={(value) => setRoleFilter(value as 'all' | OrgRole)}
                options={[
                  { value: 'all', label: 'All roles' },
                  ...orgRoles.map((item) => ({ value: item.role, label: item.role })),
                ]}
              />
              <Select
                value={statusFilter}
                onChange={(value) => setStatusFilter(value as 'all' | OrgTaskStatus)}
                options={[
                  { value: 'all', label: 'All statuses' },
                  { value: 'Not Started', label: 'Not Started' },
                  { value: 'In Progress', label: 'In Progress' },
                  { value: 'Completed', label: 'Completed' },
                  { value: 'Overdue', label: 'Overdue' },
                ]}
              />
            </div>
          }
        />
        {filtered.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">No tasks in this filter.</p>
        ) : (
          <div className="grid gap-3 p-5 pt-0 md:grid-cols-2">
            {filtered.map((task) => (
              <div key={task.id} className="rounded-2xl border border-slate-100 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-slate-400">{task.id}</p>
                    <h4 className="mt-1 font-semibold text-slate-900">{task.title}</h4>
                  </div>
                  <Badge tone={statusTone(task.status)}>{task.status}</Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm text-slate-600">
                  <p>
                    <span className="text-slate-400">Person · </span>
                    {task.assignee}
                  </p>
                  <p>
                    <span className="text-slate-400">Role · </span>
                    {task.role}
                  </p>
                  <p>
                    <span className="text-slate-400">Due · </span>
                    {formatDate(task.dueDate)}
                  </p>
                  <p>
                    <Badge tone={task.priority === 'High' ? 'danger' : task.priority === 'Medium' ? 'warning' : 'neutral'}>
                      {task.priority}
                    </Badge>
                  </p>
                </div>
                <Button variant="secondary" className="mt-3" onClick={() => advance(task.id)}>
                  Mark {nextStatus[task.status]}
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="mt-5">
        <CardHeader title="Task activity timeline" subtitle="Local events from this session and seed data" />
        <ul className="divide-y divide-slate-100">
          {activity.map((item: WorkflowActivity) => (
            <li key={item.id} className="flex gap-4 px-5 py-3 text-sm">
              <span className="w-36 shrink-0 text-xs text-slate-400">{formatDateTime(item.at)}</span>
              <span className="text-slate-700">{item.text}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Modal
        open={open}
        title="Assign a task"
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={assign}>Create task</Button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Task title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-base outline-none focus:border-brand-500"
              placeholder="e.g. Call overdue book in Salem"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Assigned person</span>
            <Select
              value={assignee}
              onChange={setAssignee}
              options={people.map((item) => ({ value: item.name, label: `${item.name} · ${item.role}` }))}
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Priority</span>
            <Select
              value={priority}
              onChange={(value) => setPriority(value as TaskPriority)}
              options={[
                { value: 'High', label: 'High' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Low', label: 'Low' },
              ]}
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Due date</span>
            <input
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-base outline-none focus:border-brand-500"
            />
          </label>
        </div>
      </Modal>
    </div>
  )
}
