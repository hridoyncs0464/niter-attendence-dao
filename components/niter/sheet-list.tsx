'use client'

import Link from 'next/link'
import { Trash2 } from 'lucide-react'
import { summarize } from '@/lib/export'
import { formatDate } from '@/lib/roster'
import { actions } from '@/lib/store'
import type { AttendanceSheet } from '@/lib/types'
import { cn } from '@/lib/utils'

export function SheetList({ sheets, compact }: { sheets: AttendanceSheet[]; compact?: boolean }) {
  if (sheets.length === 0) {
    return (
      <p className="text-sm text-muted-foreground leading-relaxed">
        {'No attendance saved yet. '}
        <Link href="/attendance/entry" className="text-primary font-medium underline">
          Take your first attendance
        </Link>
        .
      </p>
    )
  }

  const confirmDelete = (id: string) => {
    if (window.confirm('Delete this attendance sheet? This cannot be undone.')) actions.deleteSheet(id)
  }

  return (
    <>
    <ul className="md:hidden flex flex-col rounded-sm border border-border overflow-hidden">
      {sheets.map((s, i) => {
        const sum = summarize(s)
        return (
          <li
            key={s.id}
            className={cn('flex items-start gap-2 px-3 py-2.5', i > 0 && 'border-t border-border', i % 2 === 1 ? 'bg-info/15' : 'bg-card')}
          >
            <Link href={`/attendance/update/${s.id}`} className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-sm font-medium text-nav-active">
                {formatDate(s.meta.heldOnDate)}
                {s.meta.timeSlot ? ` - ${s.meta.timeSlot}` : ''}
              </span>
              <span className="text-xs text-foreground leading-relaxed text-pretty">{s.meta.course || '—'}</span>
              <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="tabular-nums">{`Present ${sum.present}/${sum.total}`}</span>
                <span
                  className={cn(
                    'rounded-sm px-1.5 py-0.5 font-semibold',
                    s.status === 'final' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                  )}
                >
                  {s.status === 'final' ? 'Final' : s.source === 'imported' ? 'Imported' : 'Draft'}
                </span>
              </span>
            </Link>
            {!compact && (
              <button
                type="button"
                aria-label={`Delete attendance for ${s.meta.course} on ${formatDate(s.meta.heldOnDate)}`}
                onClick={() => confirmDelete(s.id)}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            )}
          </li>
        )
      })}
    </ul>
    <div className="hidden md:block overflow-x-auto rounded-sm border border-border">
      <table className="w-full min-w-[620px] text-sm">
        <thead className="bg-navy text-navy-foreground">
          <tr>
            <th scope="col" className="px-3 py-2.5 text-left font-medium">
              Attendance Taken Date
            </th>
            <th scope="col" className="px-3 py-2.5 text-left font-medium">
              Course
            </th>
            <th scope="col" className="px-3 py-2.5 text-center font-medium">
              Present
            </th>
            <th scope="col" className="px-3 py-2.5 text-center font-medium">
              Status
            </th>
            {!compact && (
              <th scope="col" className="px-3 py-2.5 font-medium">
                <span className="sr-only">Delete</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {sheets.map((s, i) => {
            const sum = summarize(s)
            return (
              <tr key={s.id} className={cn('border-t border-border', i % 2 === 1 ? 'bg-info/15' : 'bg-card')}>
                <td className="px-3 py-2 whitespace-nowrap">
                  <Link href={`/attendance/update/${s.id}`} className="text-nav-active font-medium hover:underline">
                    {formatDate(s.meta.heldOnDate)}
                    {s.meta.timeSlot ? ` - ${s.meta.timeSlot}` : ''}
                    {s.meta.classType ? ` (${s.meta.classType})` : ''}
                  </Link>
                </td>
                <td className="px-3 py-2">{s.meta.course || '—'}</td>
                <td className="px-3 py-2 text-center tabular-nums">
                  {sum.present}/{sum.total}
                </td>
                <td className="px-3 py-2 text-center">
                  <span
                    className={cn(
                      'inline-block rounded-sm px-2 py-0.5 text-xs font-semibold',
                      s.status === 'final' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {s.status === 'final' ? 'Final' : s.source === 'imported' ? 'Imported' : 'Draft'}
                  </span>
                </td>
                {!compact && (
                  <td className="px-3 py-2 text-center">
                    <button
                      type="button"
                      aria-label={`Delete attendance for ${s.meta.course} on ${formatDate(s.meta.heldOnDate)}`}
                      onClick={() => confirmDelete(s.id)}
                      className="inline-flex size-8 items-center justify-center rounded-sm text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
    </>
  )
}
