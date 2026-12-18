'use client'

import { useState } from 'react'
import { actions } from '@/lib/store'
import { ErpButton, ErpInput, FieldLabel } from './erp-ui'

interface Props {
  onAdded: (course: string) => void
  onCancel: () => void
}

export function AddCourseForm({ onAdded, onCancel }: Props) {
  const [title, setTitle] = useState('')
  const [code, setCode] = useState('')
  const [credit, setCredit] = useState('')
  const [section, setSection] = useState('')

  const valid = title.trim() && code.trim()
  const preview = [title.trim(), code.trim().toUpperCase(), credit.trim()].filter(Boolean).join(' : ') +
    (section.trim() ? ` (${section.trim().toUpperCase()})` : '')

  function save() {
    if (!valid) return
    actions.addOption('courses', preview)
    onAdded(preview)
  }

  return (
    <div className="mt-3 flex flex-col gap-3 rounded-sm border border-primary/30 bg-accent/40 p-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <FieldLabel htmlFor="nc-title" required>
            Course Title
          </FieldLabel>
          <ErpInput id="nc-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Application Development Lab" />
        </div>
        <div>
          <FieldLabel htmlFor="nc-code" required>
            Course Code
          </FieldLabel>
          <ErpInput id="nc-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="CSE-2216" />
        </div>
        <div>
          <FieldLabel htmlFor="nc-credit">Credit</FieldLabel>
          <ErpInput id="nc-credit" value={credit} onChange={(e) => setCredit(e.target.value)} placeholder="1.50" inputMode="decimal" />
        </div>
        <div>
          <FieldLabel htmlFor="nc-section">Section / Group</FieldLabel>
          <ErpInput id="nc-section" value={section} onChange={(e) => setSection(e.target.value)} placeholder="A2" />
        </div>
      </div>
      {valid && (
        <p className="text-sm text-muted-foreground">
          {'Will save as: '}
          <span className="font-medium text-foreground">{preview}</span>
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <ErpButton onClick={save} disabled={!valid} className="h-9 px-4 text-sm">
          Save Course
        </ErpButton>
        <ErpButton variant="outline" onClick={onCancel} className="h-9 px-4 text-sm">
          Cancel
        </ErpButton>
      </div>
      <p className="text-xs text-muted-foreground">Saved on this device only, and available in every new sheet.</p>
    </div>
  )
}
