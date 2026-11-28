import { cn } from '../../lib/cn'

export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full bg-navy-800 font-semibold text-white',
        size === 'sm' && 'h-9 w-9 text-[13px]',
        size === 'md' && 'h-10 w-10 text-[14px]',
        size === 'lg' && 'h-12 w-12 text-[15px]',
        className,
      )}
      aria-label={name}
    >
      {initials === 'C' ? 'CH' : initials}
    </span>
  )
}
