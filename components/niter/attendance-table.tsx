'use client'

import { Trash2 } from 'lucide-react'
import type { StudentRecord } from '@/lib/types'
import { cn } from '@/lib/utils'

interface Props {
  students: StudentRecord[]
  percentages: Map<string, number>
  canRemove: boolean
  readOnly: boolean
  onChange: (index: number, patch: Partial<StudentRecord>) => void
  onRemove: (index: number) => void
  onSetAll: (status: 'P' | 'A') => void
}

export function AttendanceTable({ students, percentages, canRemove, readOnly, onChange, onRemove, onSetAll }: Props) {
  const allPresent = students.length > 0 && students.every((s) => s.status === 'P')
  const confirmRemove = (s: StudentRecord, i: number) => {
    if (window.confirm(`Remove ${s.id}${s.name ? ` (${s.name})` : ''} from this sheet?`)) onRemove(i)
  }

  return (
    <>
    <div className="md:hidden rounded-sm border border-border overflow-hidden">
      <div className="flex items-center justify-between gap-2 bg-navy text-navy-foreground px-3 py-2.5 text-sm font-medium">
        <span>Students</span>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            className="size-4 accent-info"
            checked={allPresent}
            disabled={readOnly || students.length === 0}
            onChange={(e) => onSetAll(e.target.checked ? 'P' : 'A')}
          />
          All Present
        </label>
      </div>
      <ul>
        {students.map((s, i) => {
          const present = s.status === 'P'
          const pct = percentages.get(s.id)
          return (
            <li
              key={s.id}
              className={cn('flex items-center gap-1.5 border-t border-border px-1.5 py-2', i % 2 === 1 ? 'bg-info/15' : 'bg-card')}
            >
              <span className="w-5 shrink-0 text-center text-[11px] text-muted-foreground tabular-nums">{i + 1}</span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[13px] font-medium text-nav-active whitespace-nowrap">{s.id}</span>
                  {s.section && (
                    <span className="rounded-sm bg-primary/10 px-1 py-0.5 text-[10px] font-semibold text-primary">
                      {`Sec ${s.section}`}
                    </span>
                  )}
                  {s.oldBatch && (
                    <span className="rounded-sm bg-destructive/10 px-1 py-0.5 text-[10px] font-semibold text-destructive">
                      {s.batch ? `Old ${s.batch}` : 'Old Batch'}
                    </span>
                  )}
                </span>
                <input
                  aria-label={`Name for ${s.id}`}
                  value={s.name}
                  readOnly={readOnly}
                  onChange={(e) => onChange(i, { name: e.target.value.toUpperCase() })}
                  placeholder="Add name"
                  className="w-full min-w-0 bg-transparent text-xs font-semibold uppercase text-foreground placeholder:normal-case placeholder:font-normal placeholder:text-muted-foreground focus-visible:outline-1 focus-visible:outline-primary rounded-sm"
                />
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {pct === undefined ? 'No history' : `${pct.toFixed(1)}% att.`}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={present}
                aria-label={`${s.id} ${present ? 'present' : 'absent'}`}
                disabled={readOnly}
                onClick={() => onChange(i, { status: present ? 'A' : 'P' })}
                className={cn(
                  'relative inline-flex h-9 w-14 shrink-0 items-center rounded-sm text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-70',
                  present ? 'bg-info text-info-foreground' : 'bg-destructive text-destructive-foreground',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute top-1 h-7 w-5 rounded-sm bg-foreground transition-all',
                    present ? 'left-[calc(100%-1.5rem)]' : 'left-1',
                  )}
                />
                <span className={cn('w-full', present ? 'pr-5' : 'pl-5')}>{present ? 'P' : 'A'}</span>
              </button>
              {canRemove && (
                <button
                  type="button"
                  onClick={() => confirmRemove(s, i)}
                  disabled={readOnly}
                  aria-label={`Delete ${s.id}`}
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
    <div className="hidden md:block overflow-x-auto rounded-sm border border-border">
      <table className="w-full min-w-[640px] text-sm border-collapse">
        <thead className="bg-navy text-navy-foreground">
          <tr>
            <th scope="col" className="w-16 px-2 py-3 font-medium border-r border-navy-foreground/20">
              Serial
            </th>
            <th scope="col" className="px-3 py-3 font-medium text-left border-r border-navy-foreground/20">
              Student ID / Name
            </th>
            <th scope="col" className="w-36 px-2 py-3 font-medium border-r border-navy-foreground/20">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="size-4 accent-info"
                  checked={allPresent}
                  disabled={readOnly || students.length === 0}
                  onChange={(e) => onSetAll(e.target.checked ? 'P' : 'A')}
                />
                All Present
              </label>
            </th>
            <th scope="col" className="w-32 px-2 py-3 font-medium">
              Present Percentage
            </th>
            {canRemove && (
              <th scope="col" className="w-16 px-2 py-3 font-medium border-l border-navy-foreground/20">
                Delete
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {students.map((s, i) => {
            const present = s.status === 'P'
            const pct = percentages.get(s.id)
            return (
              <tr key={s.id} className={cn('border-t border-border', i % 2 === 1 ? 'bg-info/15' : 'bg-card')}>
                <td className="text-center px-2 py-1.5 border-r border-border">{i + 1}</td>
                <td className="px-3 py-1.5 border-r border-border">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-nav-active font-medium">{s.id}</span>
                    {s.section && (
                      <span className="rounded-sm bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                        {`Sec ${s.section}`}
                      </span>
                    )}
                    {s.oldBatch && (
                      <span className="rounded-sm bg-destructive/10 px-1.5 py-0.5 text-[11px] font-semibold text-destructive">
                        {s.batch ? `Old Batch ${s.batch}` : 'Old Batch'}
                      </span>
                    )}
                  </span>
                  <input
                    aria-label={`Name for ${s.id}`}
                    value={s.name}
                    readOnly={readOnly}
                    onChange={(e) => onChange(i, { name: e.target.value.toUpperCase() })}
                    placeholder="Add name"
                    className="w-full bg-transparent text-xs font-semibold uppercase text-foreground placeholder:normal-case placeholder:font-normal placeholder:text-muted-foreground focus-visible:outline-1 focus-visible:outline-primary rounded-sm"
                  />
                </td>
                <td className="text-center px-2 py-1.5 border-r border-border">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={present}
                    aria-label={`${s.id} ${present ? 'present' : 'absent'}`}
                    disabled={readOnly}
                    onClick={() => onChange(i, { status: present ? 'A' : 'P' })}
                    className={cn(
                      'relative inline-flex h-7 w-16 items-center rounded-sm text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-70',
                      present ? 'bg-info text-info-foreground' : 'bg-destructive text-destructive-foreground',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute top-0.5 h-6 w-5 rounded-sm bg-foreground transition-all',
                        present ? 'left-[calc(100%-1.375rem)]' : 'left-0.5',
                      )}
                    />
                    <span className={cn('w-full', present ? 'pr-5' : 'pl-5')}>{present ? 'P' : 'A'}</span>
                  </button>
                </td>
                <td className="text-center px-2 py-1.5 tabular-nums">{pct === undefined ? '—' : pct.toFixed(2)}</td>
                {canRemove && (
                  <td className="text-center px-2 py-1.5 border-l border-border">
                    <button
                      type="button"
                      onClick={() => confirmRemove(s, i)}
                      disabled={readOnly}
                      aria-label={`Delete ${s.id}`}
                      title={`Delete ${s.id}`}
                      className="inline-flex size-8 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted-foreground"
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
