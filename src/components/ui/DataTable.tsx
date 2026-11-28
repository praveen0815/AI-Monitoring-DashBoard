import { ArrowDown, ArrowUp, ArrowUpDown, Inbox } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { EmptyState } from './EmptyState'

export interface Column<T> {
  key: string
  header: string
  sortable?: boolean
  className?: string
  render: (row: T) => ReactNode
  sortValue?: (row: T) => string | number
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  pageSize = 8,
}: {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  pageSize?: number
}) {
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)

  const sorted = useMemo(() => {
    if (!sortKey) return rows
    const column = columns.find((item) => item.key === sortKey)
    if (!column?.sortValue) return rows
    return [...rows].sort((a, b) => {
      const left = column.sortValue!(a)
      const right = column.sortValue!(b)
      if (left < right) return direction === 'asc' ? -1 : 1
      if (left > right) return direction === 'asc' ? 1 : -1
      return 0
    })
  }, [columns, direction, rows, sortKey])

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const paged = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setDirection((value) => (value === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setDirection('asc')
    }
    setPage(1)
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title="No records match this view"
        description="Try clearing search or choosing a different filter. Demo data stays on this device only."
      />
    )
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-[15px]">
          <thead className="border-b border-slate-100 bg-slate-50/80 text-[13px] tracking-wide text-slate-500 uppercase">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className={cn('px-5 py-3.5 font-semibold', column.className)}>
                  {column.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(column.key)}
                      className="inline-flex items-center gap-1.5 hover:text-slate-800"
                    >
                      {column.header}
                      {sortKey !== column.key ? (
                        <ArrowUpDown size={14} />
                      ) : direction === 'asc' ? (
                        <ArrowUp size={14} />
                      ) : (
                        <ArrowDown size={14} />
                      )}
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paged.map((row) => (
              <tr key={rowKey(row)} className="hover:bg-slate-50/70">
                {columns.map((column) => (
                  <td key={column.key} className={cn('px-5 py-4 text-slate-700', column.className)}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-[14px] text-slate-500">
        <span>
          {sorted.length} record{sorted.length === 1 ? '' : 's'}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => setPage((value) => value - 1)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 disabled:opacity-40"
          >
            Prev
          </button>
          <span>
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => setPage((value) => value + 1)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}
