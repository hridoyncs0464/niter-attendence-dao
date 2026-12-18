'use client'

import Link from 'next/link'
import { ClipboardPlus, FileUp, ListChecks, PieChart } from 'lucide-react'
import { useAppState } from '@/lib/store'
import type { Mode } from '@/lib/types'
import { PageTitle, Panel } from './erp-ui'
import { SheetList } from './sheet-list'

export function HomeDashboard({ mode }: { mode: Mode }) {
  const { sheets } = useAppState()
  const actionsList = [
    { href: '/attendance/entry', label: 'Class Attendance Entry', desc: 'Start a new attendance sheet', icon: ClipboardPlus },
    { href: '/attendance/update', label: 'Class Attendance Update', desc: 'Edit, export or share saved sheets', icon: ListChecks },
    ...(mode === 'teacher'
      ? [{ href: '/attendance/import', label: 'Import Student File', desc: 'Review a PDF-companion JSON, CSV or Excel file', icon: FileUp }]
      : []),
    { href: '/attendance/report', label: 'Attendance Report', desc: 'Course-wise present percentage', icon: PieChart },
  ]

  return (
    <div className="flex flex-col gap-5">
      <PageTitle>{mode === 'teacher' ? 'Teacher Dashboard' : 'Student Dashboard'}</PageTitle>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {actionsList.map(({ href, label, desc, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group rounded-md border border-border bg-card p-4 flex items-start gap-3 shadow-[0_1px_6px_rgba(16,40,75,0.12)] hover:border-primary transition-colors focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span className="size-10 shrink-0 rounded-sm bg-primary text-primary-foreground flex items-center justify-center">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col">
              <span className="font-semibold text-primary group-hover:underline">{label}</span>
              <span className="text-sm text-muted-foreground leading-relaxed">{desc}</span>
            </span>
          </Link>
        ))}
      </div>

      <Panel>
        <h2 className="text-base font-semibold mb-3">Recent Attendance</h2>
        <SheetList sheets={sheets.slice(0, 5)} compact />
      </Panel>
    </div>
  )
}
