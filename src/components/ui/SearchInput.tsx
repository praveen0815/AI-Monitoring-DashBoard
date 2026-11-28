import { Search } from 'lucide-react'
import { cn } from '../../lib/cn'

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search',
  className,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}) {
  return (
    <label
      className={cn(
        'flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base',
        className,
      )}
    >
      <Search size={18} className="text-slate-400" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
      />
    </label>
  )
}
