'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { AddCourseForm } from './add-course-form'
import {
  AC_BLOCK_OPTIONS,
  formatHeldInSelection,
  formatRoomLocation,
  LEVEL_OPTIONS,
  parseHeldInSelection,
  parseRoomLocation,
  REQUIRED,
  STUDENT_FIELDS,
  TEACHER_FIELDS,
  TERM_OPTIONS,
  type FieldKey,
} from '@/lib/config'
import type { Mode, OptionLists, SheetMeta } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ErpInput, ErpSelect, FieldLabel } from './erp-ui'

interface Props {
  mode: Mode
  meta: SheetMeta
  options: OptionLists
  errors: Set<FieldKey>
  onChange: (key: FieldKey, value: string) => void
  children?: React.ReactNode
}

export function MetaForm({ mode, meta, options, errors, onChange, children }: Props) {
  const fields = mode === 'teacher' ? TEACHER_FIELDS : STUDENT_FIELDS
  const required = new Set(REQUIRED[mode])
  const [addingCourse, setAddingCourse] = useState(false)

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 items-end">
      {fields.map((f) => {
        const id = `meta-${f.key}`
        const value = meta[f.key]
        const invalid = errors.has(f.key)
        const list = f.options ? options[f.options] : []
        const listWithCurrent = value && !list.includes(value) ? [value, ...list] : list
        return (
          <div key={f.key} className={cn(f.span === 'wide' && 'sm:col-span-2 lg:col-span-2')}>
            <FieldLabel
              htmlFor={
                f.kind === 'levelTerm' ? `${id}-level` : f.kind === 'acRoom' ? `${id}-block` : id
              }
              required={required.has(f.key)}
            >
              {f.label}
            </FieldLabel>
            {f.kind === 'acRoom' ? (
              <AcRoomField id={id} value={value} onChange={(v) => onChange(f.key, v)} />
            ) : f.kind === 'levelTerm' ? (
              <LevelTermSelect id={id} value={value} invalid={invalid} onChange={(v) => onChange(f.key, v)} />
            ) : f.kind === 'select' ? (
              <ErpSelect
                id={id}
                value={value}
                disabled={f.key === 'program'}
                aria-invalid={invalid || undefined}
                onChange={(e) => onChange(f.key, e.target.value)}
              >
                <option value="">-Select-</option>
                {listWithCurrent.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </ErpSelect>
            ) : (
              <ErpInput
                id={id}
                type={f.kind === 'date' ? 'date' : 'text'}
                value={value}
                aria-invalid={invalid || undefined}
                placeholder={f.kind === 'text' ? (f.key === 'teacherName' ? 'Course teacher name' : 'Your name / class rep') : undefined}
                onChange={(e) => onChange(f.key, e.target.value)}
              />
            )}
            {invalid && <p className="mt-1 text-xs text-destructive">This field is required.</p>}
            {f.key === 'course' &&
              (addingCourse ? (
                <AddCourseForm
                  onCancel={() => setAddingCourse(false)}
                  onAdded={(course) => {
                    onChange('course', course)
                    setAddingCourse(false)
                  }}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingCourse(true)}
                  className="mt-1.5 inline-flex items-center gap-1 text-sm font-medium text-nav-active hover:underline"
                >
                  <Plus className="size-4" aria-hidden />
                  Add New Course
                </button>
              ))}
          </div>
        )
      })}
      {children}
    </div>
  )
}

function AcRoomField({
  id,
  value,
  onChange,
}: {
  id: string
  value: string
  onChange: (value: string) => void
}) {
  const { acBlock, roomNumber } = parseRoomLocation(value)

  return (
    <div className="grid grid-cols-2 gap-3">
      <ErpSelect
        id={`${id}-block`}
        aria-label="AC block (optional)"
        value={acBlock}
        onChange={(event) => onChange(formatRoomLocation(event.target.value, roomNumber))}
      >
        <option value="">AC block (optional)</option>
        {AC_BLOCK_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </ErpSelect>
      <ErpInput
        id={`${id}-number`}
        type="text"
        aria-label="Room number (optional)"
        placeholder="Room number (optional)"
        value={roomNumber}
        onChange={(event) => onChange(formatRoomLocation(acBlock, event.target.value))}
      />
    </div>
  )
}

function LevelTermSelect({
  id,
  value,
  invalid,
  onChange,
}: {
  id: string
  value: string
  invalid: boolean
  onChange: (value: string) => void
}) {
  const { level, term } = parseHeldInSelection(value)

  return (
    <div className="grid grid-cols-2 gap-3">
      <ErpSelect
        id={`${id}-level`}
        aria-label="Level"
        aria-invalid={invalid || undefined}
        value={level}
        onChange={(event) => onChange(formatHeldInSelection(event.target.value, term))}
      >
        <option value="">Level</option>
        {LEVEL_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {`Level ${option}`}
          </option>
        ))}
      </ErpSelect>
      <ErpSelect
        id={`${id}-term`}
        aria-label="Term"
        aria-invalid={invalid || undefined}
        value={term}
        onChange={(event) => onChange(formatHeldInSelection(level, event.target.value))}
      >
        <option value="">Term</option>
        {TERM_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {`Term ${option}`}
          </option>
        ))}
      </ErpSelect>
    </div>
  )
}
