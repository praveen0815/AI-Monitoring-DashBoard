import { PhoneCall, PhoneOff, Sparkles, X } from 'lucide-react'
import { useEffect } from 'react'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { cn } from '../../lib/cn'
import { formatDateTime } from '../../lib/format'
import type {
  CallPhase,
  CallSummaryRecord,
  ConversationLine,
  EmployeeCallContext,
} from '../../features/branchCalling/types'
import type { CollectionAccount } from '../../types'

const phaseLabel: Record<CallPhase, string> = {
  initiating: 'Initiating Call',
  ringing: 'Ringing',
  connected: 'Connected',
  completed: 'Call Completed',
  summary: 'Call Completed',
}

function formatDuration(total: number) {
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function CallSessionModal({
  open,
  customer,
  context,
  phase,
  durationSeconds,
  conversation,
  summary,
  onEndCall,
  onClose,
}: {
  open: boolean
  customer: CollectionAccount | null
  context: EmployeeCallContext
  phase: CallPhase
  durationSeconds: number
  conversation: ConversationLine[]
  summary: CallSummaryRecord | null
  onEndCall: () => void
  onClose: () => void
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && phase === 'summary') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose, phase])

  if (!open || !customer) return null

  const showConversation = phase === 'connected' || phase === 'completed' || phase === 'summary'
  const showSummary = phase === 'summary' && summary

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-slate-900/45" aria-label="Close" onClick={phase === 'summary' ? onClose : undefined} />
      <div className="card-shadow relative z-10 flex max-h-[min(92vh,820px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-navy-900 to-navy-800 px-5 py-4 text-white">
          <div>
            <p className="text-[13px] font-medium text-sky-200">Simulated outbound call · demo only</p>
            <h2 className="font-display mt-1 text-[20px] font-bold">{customer.customer}</h2>
            <p className="mt-0.5 text-[15px] text-slate-200">{customer.mobile}</p>
          </div>
          {phase === 'summary' ? (
            <Button variant="ghost" className="text-white hover:bg-white/10" onClick={onClose} aria-label="Close">
              <X size={20} />
            </Button>
          ) : null}
        </div>

        <div className="grid gap-4 border-b border-slate-100 px-5 py-4 sm:grid-cols-3">
          <div>
            <p className="text-[13px] text-slate-500">Employee role</p>
            <p className="text-[15px] font-semibold text-slate-900">{context.role}</p>
            <p className="text-[13px] text-slate-500">{context.displayName}</p>
          </div>
          <div>
            <p className="text-[13px] text-slate-500">Call status</p>
            <Badge
              tone={phase === 'connected' ? 'success' : phase === 'ringing' ? 'warning' : 'info'}
              className="mt-1 text-[13px]"
            >
              {phaseLabel[phase]}
            </Badge>
          </div>
          <div>
            <p className="text-[13px] text-slate-500">Duration</p>
            <p className="font-display text-[22px] font-bold text-slate-900">{formatDuration(durationSeconds)}</p>
          </div>
        </div>

        <div className="panel-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {phase === 'initiating' || phase === 'ringing' ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <span
                className={cn(
                  'flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-600',
                  phase === 'ringing' && 'animate-pulse',
                )}
              >
                <PhoneCall size={36} />
              </span>
              <p className="mt-4 text-[17px] font-semibold text-slate-800">
                {phase === 'initiating' ? 'Connecting to customer…' : 'Ringing customer mobile…'}
              </p>
              <p className="mt-1 text-[14px] text-slate-500">No telephony provider is connected in this demo.</p>
            </div>
          ) : null}

          {showConversation ? (
            <div>
              <h3 className="mb-3 text-[14px] font-semibold tracking-wide text-slate-500 uppercase">Live transcript</h3>
              <div className="space-y-3">
                {conversation.map((line, index) => (
                  <div
                    key={index}
                    className={cn(
                      'max-w-[92%] rounded-2xl px-4 py-3 text-[15px] leading-6',
                      line.speaker === 'employee'
                        ? 'ml-auto bg-navy-900 text-white'
                        : 'bg-slate-100 text-slate-700',
                    )}
                  >
                    <p className="mb-1 text-[12px] font-semibold uppercase opacity-70">
                      {line.speaker === 'employee' ? context.displayName : customer.customer}
                    </p>
                    {line.text}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {showSummary && summary ? (
            <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-4">
              <div className="flex items-center gap-2 text-violet-800">
                <Sparkles size={18} />
                <p className="text-[14px] font-semibold">AI-generated summary (simulated)</p>
              </div>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                <SummaryField label="Customer" value={summary.customerName} />
                <SummaryField label="Call outcome" value={summary.callOutcome} />
                <SummaryField label="Pending EMI" value={summary.pendingEmi} />
                <SummaryField label="Customer response" value={summary.customerResponse} />
                <SummaryField label="Reason for delay" value={summary.delayReason} />
                <SummaryField label="Payment commitment" value={`${summary.promisedAmount} by ${summary.promisedDate}`} />
                <SummaryField label="Follow-up date" value={summary.followUpDate} />
                <SummaryField label="Recommended action" value={summary.recommendedAction} className="sm:col-span-2" />
              </dl>
              <p className="mt-3 text-[13px] leading-5 text-violet-900/80">{summary.conversationSummary}</p>
              <p className="mt-2 text-[12px] text-violet-700">Generated at {formatDateTime(new Date().toISOString())} · local demo only</p>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-4">
          {phase === 'connected' ? (
            <Button variant="danger" className="text-[15px]" onClick={onEndCall}>
              <PhoneOff size={18} />
              End call
            </Button>
          ) : null}
          {phase === 'summary' ? (
            <Button className="text-[15px]" onClick={onClose}>
              Close summary
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function SummaryField({
  label,
  value,
  className,
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div className={className}>
      <dt className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-[15px] font-medium text-slate-900">{value}</dd>
    </div>
  )
}