'use client'

import { GraduationCap, ClipboardCheck } from 'lucide-react'
import { actions } from '@/lib/store'
import type { Mode } from '@/lib/types'
import { cn } from '@/lib/utils'

const MODES: { mode: Mode; title: string; description: string; icon: typeof GraduationCap }[] = [
  {
    mode: 'student',
    title: 'Student Mode',
    description:
      'Create attendance sheets, generate student IDs, mark attendance, and share PDF or Excel files with teachers.',
    icon: GraduationCap,
  },
  {
    mode: 'teacher',
    title: 'Teacher Mode',
    description:
      'Create and manage official-style attendance sheets, import student-generated files, add academic information, remove students, and prepare ERP-compatible reports.',
    icon: ClipboardCheck,
  },
]

export function ModeSelect({ current }: { current?: Mode | null }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {MODES.map(({ mode, title, description, icon: Icon }) => {
        const selected = current === mode
        return (
          <button
            key={mode}
            type="button"
            onClick={() => actions.setMode(mode)}
            aria-pressed={selected}
            className={cn(
              'text-left rounded-md border bg-card p-5 md:p-6 flex flex-col gap-3 transition-colors shadow-[0_1px_6px_rgba(16,40,75,0.12)] focus-visible:outline-2 focus-visible:outline-primary',
              selected ? 'border-primary ring-2 ring-primary' : 'border-border hover:border-primary/60',
            )}
          >
            <span className="flex items-center gap-3">
              <span className="size-11 rounded-sm bg-primary text-primary-foreground flex items-center justify-center">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <span className="text-lg font-semibold text-primary">{title}</span>
              {selected && <span className="ml-auto text-xs font-semibold bg-info text-info-foreground px-2 py-1 rounded-sm">Active</span>}
            </span>
            <span className="text-sm leading-relaxed text-muted-foreground text-pretty">{description}</span>
          </button>
        )
      })}
    </div>
  )
}
