import {
  BarChart3,
  Bot,
  ClipboardList,
  Lightbulb,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { useDemo } from '../context/DemoContext'
import { historySeed, mockReplies, suggestedQuestions } from '../data/assistant'
import { cn } from '../lib/cn'
import type { ChatMessage } from '../types'

type AgentId = 'insights' | 'tasks' | 'collections' | 'reporting'

const agents: {
  id: AgentId
  name: string
  description: string
  status: string
  icon: typeof Lightbulb
  accent: string
  greeting: string
}[] = [
  {
    id: 'insights',
    name: 'Insights Agent',
    description: 'Explains pending books, scores and recovery gaps from the demo ledger.',
    status: 'Ready',
    icon: Lightbulb,
    accent: 'bg-violet-50 text-violet-600',
    greeting: mockReplies.insights,
  },
  {
    id: 'tasks',
    name: 'Task Manager Agent',
    description: 'Surfaces assigned vs completed work for the mock employee roster.',
    status: 'Ready',
    icon: ClipboardList,
    accent: 'bg-cyan-50 text-cyan-600',
    greeting: mockReplies.tasks,
  },
  {
    id: 'collections',
    name: 'Collection Assistant',
    description: 'Briefs receipts, overdue customers and EMI queues. No payments are posted.',
    status: 'Ready',
    icon: Wallet,
    accent: 'bg-emerald-50 text-emerald-600',
    greeting: mockReplies.collections,
  },
  {
    id: 'reporting',
    name: 'Reporting Agent',
    description: 'Assembles chairman-style summaries from static MIS cards.',
    status: 'Ready',
    icon: BarChart3,
    accent: 'bg-amber-50 text-amber-600',
    greeting: mockReplies.reporting,
  },
]

function replyFor(prompt: string) {
  const text = prompt.toLowerCase()
  if (text.includes('highest pending') || (text.includes('pending collection') && text.includes('branch'))) {
    return mockReplies.pendingBranch
  }
  if (text.includes("today") && text.includes('collection')) return mockReplies.today
  if (text.includes('pending task') || text.includes('agents have')) return mockReplies.agents
  if (text.includes('performance summary') || text.includes('branch performance')) return mockReplies.summary
  if (text.includes('need attention') || text.includes('needing attention')) return mockReplies.attention
  if (text.includes('insight')) return mockReplies.insights
  if (text.includes('task')) return mockReplies.tasks
  if (text.includes('collect')) return mockReplies.collections
  if (text.includes('report')) return mockReplies.reporting
  return mockReplies.default
}

const cannedThreads: Record<string, ChatMessage[]> = {
  'th-01': [
    { id: 'h1', role: 'user', content: 'Which branch has the highest pending collections?', time: '10:17' },
    { id: 'h2', role: 'assistant', content: mockReplies.pendingBranch, time: '10:18' },
  ],
  'th-02': [
    { id: 'h3', role: 'user', content: "Show today's collection performance.", time: '09:41' },
    { id: 'h4', role: 'assistant', content: mockReplies.today, time: '09:42' },
  ],
  'th-03': [
    { id: 'h5', role: 'user', content: 'Identify branches that need attention.', time: 'Yesterday' },
    { id: 'h6', role: 'assistant', content: mockReplies.attention, time: 'Yesterday' },
  ],
}

export function AIAssistant() {
  const { notify } = useDemo()
  const [agentId, setAgentId] = useState<AgentId>('insights')
  const [threadId, setThreadId] = useState('new')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const agent = agents.find((item) => item.id === agentId) ?? agents[0]

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, typing])

  const ask = (prompt: string) => {
    const trimmed = prompt.trim()
    if (!trimmed || typing) return
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    }
    setMessages((current) => [...current, userMessage])
    setInput('')
    setTyping(true)
    window.setTimeout(() => {
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: replyFor(trimmed),
          time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        },
      ])
      setTyping(false)
    }, 1100)
  }

  const openAgent = (id: AgentId) => {
    const next = agents.find((item) => item.id === id) ?? agents[0]
    setAgentId(id)
    setThreadId('new')
    setMessages([
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: next.greeting,
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      },
    ])
    notify({
      title: `${next.name} opened`,
      description: 'Still a simulated assistant. No model is called.',
      tone: 'info',
    })
  }

  const showWelcome = messages.length === 0 && !typing

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-violet-600 uppercase">AI Demo – Simulated Responses</p>
          <h1 className="font-display mt-1 text-[26px] leading-tight font-bold text-slate-900 sm:text-[28px] lg:text-[30px]">AI Assistant</h1>
          <p className="mt-1.5 text-[15px] leading-6 text-slate-500">
            Conversational workspace for GroupLoan. No LLM, API or backend is connected.
          </p>
        </div>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-100">
          Offline script · mock replies only
        </span>
      </div>

      <div className="mb-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {agents.map((item) => (
          <Card key={item.id} className={cn('p-4', agentId === item.id && messages.length > 0 ? 'ring-2 ring-violet-200' : '')}>
            <div className="flex items-start justify-between gap-3">
              <div className={cn('flex h-11 w-11 items-center justify-center rounded-2xl', item.accent)}>
                <item.icon size={20} />
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {item.status}
              </span>
            </div>
            <h3 className="font-display mt-3 text-[17px] font-semibold text-slate-900">{item.name}</h3>
            <p className="mt-1 text-sm leading-6 text-slate-500">{item.description}</p>
            <Button variant="soft" className="mt-3 w-full" onClick={() => openAgent(item.id)}>
              Open Assistant
            </Button>
          </Card>
        ))}
      </div>

      <div className="grid min-h-[640px] overflow-hidden rounded-2xl border border-slate-200 bg-white xl:grid-cols-[240px_1fr_260px]">
        <aside className="border-b border-slate-100 bg-slate-50/80 xl:border-r xl:border-b-0">
          <div className="flex items-center justify-between px-4 py-4">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">History</p>
            <Button
              variant="ghost"
              className="px-2"
              onClick={() => {
                setThreadId('new')
                setMessages([])
              }}
              aria-label="New conversation"
            >
              <Plus size={16} />
            </Button>
          </div>
          <button
            type="button"
            onClick={() => {
              setThreadId('new')
              setMessages([])
            }}
            className={cn(
              'mx-3 mb-1 w-[calc(100%-1.5rem)] rounded-xl px-3 py-2.5 text-left text-sm',
              threadId === 'new' ? 'bg-white font-semibold text-slate-900 shadow-sm' : 'text-slate-600 hover:bg-white/70',
            )}
          >
            New conversation
          </button>
          {historySeed.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setThreadId(item.id)
                setMessages(cannedThreads[item.id] ?? [])
              }}
              className={cn(
                'mx-3 mb-1 w-[calc(100%-1.5rem)] rounded-xl px-3 py-2.5 text-left',
                threadId === item.id ? 'bg-white shadow-sm' : 'hover:bg-white/70',
              )}
            >
              <span className="block truncate text-sm font-medium text-slate-800">{item.title}</span>
              <span className="mt-0.5 block truncate text-xs text-slate-400">
                {item.time} · {item.preview}
              </span>
            </button>
          ))}
        </aside>

        <section className="flex min-h-[520px] flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-violet-500" />
              <p className="text-sm font-semibold text-slate-800">{agent.name}</p>
            </div>
            <Button
              variant="ghost"
              onClick={() => {
                setMessages([])
                setThreadId('new')
                notify({ title: 'Conversation cleared', description: 'Thread reset on this device.', tone: 'info' })
              }}
            >
              <Trash2 size={15} />
              Clear conversation
            </Button>
          </div>

          <div ref={listRef} className="panel-scroll flex-1 overflow-y-auto px-5 py-6">
            {showWelcome ? (
              <div className="mx-auto flex max-w-xl flex-col items-center py-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500 to-cyan-400 text-white">
                  <Bot size={28} />
                </div>
                <h2 className="font-display text-3xl font-bold text-slate-900">Hello, Chairman!</h2>
                <p className="mt-2 text-base text-slate-500">Your NBFC intelligent assistant is ready to help.</p>
                <p className="mt-3 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                  AI Demo – Simulated Responses
                </p>
                <div className="mt-6 flex w-full flex-col gap-2">
                  {suggestedQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => ask(question)}
                      className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-[15px] leading-6 text-slate-700 hover:border-violet-200 hover:bg-violet-50"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message) => (
                  <div key={message.id} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start gap-2'}>
                    {message.role === 'assistant' ? (
                      <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600">
                        <Bot size={14} />
                      </span>
                    ) : null}
                    <div
                      className={
                        message.role === 'user'
                          ? 'max-w-[80%] rounded-2xl rounded-br-md bg-navy-900 px-4 py-3 text-sm leading-6 text-white'
                          : 'max-w-[80%] rounded-2xl rounded-bl-md bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700'
                      }
                    >
                      <p className="mb-1 text-[13px] opacity-70">{message.time}</p>
                      {message.content}
                    </div>
                  </div>
                ))}
                {typing ? (
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-violet-600">
                      <Bot size={14} />
                    </span>
                    <div className="flex gap-1 rounded-2xl bg-slate-50 px-4 py-3">
                      <span className="typing-dot h-2 w-2 rounded-full bg-slate-400" />
                      <span className="typing-dot h-2 w-2 rounded-full bg-slate-400" style={{ animationDelay: '0.15s' }} />
                      <span className="typing-dot h-2 w-2 rounded-full bg-slate-400" style={{ animationDelay: '0.3s' }} />
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 p-4">
            {!showWelcome ? (
              <div className="mb-3 flex flex-wrap gap-2">
                {suggestedQuestions.slice(0, 3).map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => ask(question)}
                    className="rounded-full border border-slate-200 px-3.5 py-1.5 text-[14px] text-slate-600 hover:bg-slate-50"
                  >
                    {question}
                  </button>
                ))}
              </div>
            ) : null}
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                ask(input)
              }}
            >
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask a demo question…"
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-base outline-none focus:border-violet-400"
              />
              <Button type="submit" disabled={typing || !input.trim()}>
                <Send size={16} />
                Send
              </Button>
            </form>
          </div>
        </section>

        <aside className="hidden border-l border-slate-100 bg-slate-50/60 p-5 xl:block">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Assistant profile</p>
          <div className="mt-4 flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500 to-cyan-400 text-white">
              <Bot size={28} />
            </div>
            <h3 className="font-display mt-3 text-lg font-semibold text-slate-900">Ria</h3>
            <p className="text-sm text-slate-500">{agent.name}</p>
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Demo ready
            </span>
          </div>
          <ul className="mt-6 space-y-2 text-sm text-slate-600">
            <li>Tenant: GroupLoan NBFC</li>
            <li>User: Chairman</li>
            <li>Mode: Scripted replies</li>
            <li>Model: None connected</li>
          </ul>
          <p className="mt-6 rounded-xl bg-white px-3 py-2 text-xs leading-5 text-slate-500 ring-1 ring-slate-100">
            Every answer on this page is authored mock copy for product demonstration. Nothing is sent off-device.
          </p>
        </aside>
      </div>
    </div>
  )
}
