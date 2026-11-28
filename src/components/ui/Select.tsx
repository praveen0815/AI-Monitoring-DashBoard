import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'

export function Select({
  value,
  options,
  onChange,
  className,
}: {
  value: string
  options: { label: string; value: string }[]
  onChange: (value: string) => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const current = options.find((option) => option.value === value)?.label ?? value

  useEffect(() => {
    const onDoc = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex w-full min-w-[160px] items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[15px] font-medium text-slate-700 hover:bg-slate-50"
      >
        <span className="truncate">{current}</span>
        <ChevronDown size={16} className={cn('text-slate-400 transition', open && 'rotate-180')} />
      </button>
      {open ? (
        <div className="card-shadow absolute z-30 mt-2 w-full min-w-[180px] overflow-hidden rounded-xl border border-slate-100 bg-white py-1">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                onChange(option.value)
                setOpen(false)
              }}
              className={cn(
                'flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[15px] hover:bg-slate-50',
                option.value === value ? 'font-semibold text-brand-700' : 'text-slate-700',
              )}
            >
              {option.label}
              {option.value === value ? <Check size={14} /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
