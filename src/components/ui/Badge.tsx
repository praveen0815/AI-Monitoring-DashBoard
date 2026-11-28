import type { StatusTone } from '../../types'
import { cn } from '../../lib/cn'

const tones: Record<StatusTone, string> = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  warning: 'bg-amber-50 text-amber-700 ring-amber-100',
  danger: 'bg-rose-50 text-rose-700 ring-rose-100',
  info: 'bg-sky-50 text-sky-700 ring-sky-100',
  purple: 'bg-violet-50 text-violet-700 ring-violet-100',
  neutral: 'bg-slate-100 text-slate-600 ring-slate-200',
}

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode
  tone?: StatusTone
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-[13px] leading-4 font-semibold ring-1 ring-inset',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function statusTone(status: string): StatusTone {
  const value = status.toLowerCase()
  if (['on track', 'paid', 'active', 'online', 'settled', 'disbursement', 'disbursed', 'approved', 'on duty', 'success', 'verified', 'done', 'completed'].includes(value)) return 'success'
  if (['watch', 'ptp', 'break', 'partial', 'pending', 'sanction', 'credit check', 'document verification', 'needs attention', 'field', 'received', 'on leave', 'open', 'not started'].includes(value)) return 'warning'
  if (['at risk', 'broken ptp', 'rejected', 'offline', 'no contact', '90+', 'overdue'].includes(value)) return 'danger'
  if (['in progress', 'on call', 'application', 'application submitted', 'underwriting', 'under review', 'partially paid'].includes(value)) return 'info'
  if (['paused', 'draft', 'legal desk'].includes(value)) return 'purple'
  return 'neutral'
}
