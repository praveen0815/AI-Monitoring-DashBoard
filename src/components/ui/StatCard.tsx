import { TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'
import { Card } from './Card'

const accents = {
  blue: 'bg-blue-50 text-brand-600',
  cyan: 'bg-cyan-50 text-cyan-600',
  green: 'bg-emerald-50 text-emerald-600',
  purple: 'bg-violet-50 text-violet-600',
  orange: 'bg-amber-50 text-amber-600',
}

const cardTints = {
  blue: 'border-blue-100',
  cyan: 'border-cyan-100',
  green: 'border-emerald-100',
  purple: 'border-violet-100',
  orange: 'border-amber-100',
}

export function StatCard({
  label,
  value,
  hint,
  delta,
  trend,
  trendPositive,
  icon: Icon,
  accent = 'blue',
}: {
  label: string
  value: string
  hint?: string
  delta?: number
  trend?: string
  trendPositive?: boolean
  icon: LucideIcon
  accent?: keyof typeof accents
}) {
  const labelText =
    trend ??
    (delta !== undefined ? `${delta >= 0 ? '+' : ''}${Number.isInteger(delta) ? delta : delta.toFixed(1)}%` : undefined)
  const up = trendPositive ?? (delta !== undefined ? delta >= 0 : labelText ? !labelText.startsWith('-') : true)

  return (
    <Card className={cn('border p-5', cardTints[accent])}>
      <div className="flex items-start justify-between gap-3">
        <div
          className={cn(
            'flex h-11 w-11 items-center justify-center rounded-2xl',
            accents[accent],
          )}
        >
          <Icon size={20} />
        </div>
        {labelText ? (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold',
              up ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700',
            )}
          >
            {up ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {labelText}
          </span>
        ) : null}
      </div>
      <p className="mt-4 text-[15px] font-medium text-slate-500 sm:text-base">{label}</p>
      <p className="font-display mt-1 text-[30px] leading-none font-bold tracking-tight text-slate-900 sm:text-[32px] xl:text-[34px]">
        {value}
      </p>
      {hint ? <p className="mt-1.5 text-[13px] leading-5 text-slate-400">{hint}</p> : null}
    </Card>
  )
}
