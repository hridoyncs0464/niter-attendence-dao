'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Lock, Unlock, UsersRound } from 'lucide-react'
import { DEPARTMENT_ID_PREFIX, DEPARTMENT_PROGRAM, isCompleteHeldInSelection, REQUIRED, type FieldKey } from '@/lib/config'
import { summarize } from '@/lib/export'
import { courseStats, latestRosterForCourse, mergeStudents, todayIso } from '@/lib/roster'
import { actions, newId, useAppState } from '@/lib/store'
import { EMPTY_META, type AttendanceSheet, type Mode, type SheetMeta, type StudentRecord } from '@/lib/types'
import { AttendanceTable } from './attendance-table'
import { ErpButton, Panel } from './erp-ui'
import { ExportBar } from './export-bar'
import { MetaForm } from './meta-form'
import { RosterBuilder } from './roster-builder'

export function SheetEditor({ initial, mode }: { initial?: AttendanceSheet; mode: Mode }) {
  const router = useRouter()
  const { sheets, options, profile } = useAppState()
  const [sheetId, setSheetId] = useState(() => initial?.id ?? newId())
  const [createdAt, setCreatedAt] = useState(() => initial?.createdAt ?? new Date().toISOString())
  const [meta, setMeta] = useState<SheetMeta>(
    () =>
      initial?.meta ?? {
        ...EMPTY_META,
        department: options.departments.length === 1 ? options.departments[0] : '',
        program:
          (options.departments.length === 1 ? DEPARTMENT_PROGRAM[options.departments[0]] : undefined) ??
          (options.programs.length === 1 ? options.programs[0] : ''),
        heldIn: options.heldIn.length === 1 ? options.heldIn[0] : '',
        classType: mode === 'teacher' ? 'Regular' : '',
        scheduleDate: '',
        heldOnDate: todayIso(),
        takenBy: profile.name,
      },
  )
  const [students, setStudents] = useState<StudentRecord[]>(initial?.students ?? [])
  const [status, setStatus] = useState(initial?.status ?? 'draft')
  const [errors, setErrors] = useState<Set<FieldKey>>(new Set())
  const [showRoster, setShowRoster] = useState(!initial)
  const [notice, setNotice] = useState('')
  const [dirty, setDirty] = useState(false)

  const readOnly = status === 'final'

  const sheet: AttendanceSheet = {
    id: sheetId,
    createdAt,
    updatedAt: initial?.updatedAt ?? createdAt,
    mode: initial?.mode ?? mode,
    status,
    source: initial?.source ?? 'created',
    meta,
    students,
  }

  const percentages = useMemo(() => {
    const others = sheets.filter((s) => s.id !== sheetId)
    const stats = courseStats([...others, { ...sheet, meta, students }], meta.course)
    return new Map(stats.map((s) => [s.id, s.percentage]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheets, sheetId, meta.course, students])

  function validate() {
    const missing = new Set(REQUIRED[mode].filter((k) => !meta[k]?.trim()))
    if (mode === 'teacher' && !isCompleteHeldInSelection(meta.heldIn)) missing.add('heldIn')
    setErrors(missing)
    return missing.size === 0
  }

  function updateMeta(key: FieldKey, value: string) {
    const program = key === 'department' ? DEPARTMENT_PROGRAM[value] : undefined
    setMeta((m) => ({ ...m, [key]: value, ...(program ? { program } : {}) }))
    setDirty(true)
    if (errors.has(key) || (program && errors.has('program'))) {
      const next = new Set(errors)
      next.delete(key)
      if (program) next.delete('program')
      setErrors(next)
    }
  }

  function loadStudents() {
    setNotice('')
    if (!validate()) return
    const alreadySaved = sheets.some((s) => s.id === sheetId)
    if (alreadySaved) {
      setSheetId(newId())
      setCreatedAt(new Date().toISOString())
    }
    setStatus('draft')
    const previous = latestRosterForCourse(sheets, meta.course, alreadySaved ? '' : sheetId)
    if (previous) {
      setStudents(previous.map((s) => ({ ...s, status: 'P' as const, comment: '' })))
      setDirty(true)
      setShowRoster(false)
      setNotice(`New attendance ready: ${previous.length} students loaded for this course, all marked present.`)
    } else {
      setStudents([])
      setDirty(false)
      setShowRoster(true)
      setNotice('No saved list for this course yet — generate or paste the student IDs below.')
    }
  }

  function applyRoster(list: StudentRecord[], replace: boolean) {
    setStudents((cur) => (replace ? mergeStudents([], list) : mergeStudents(cur, list)))
    setDirty(true)
    setShowRoster(false)
    setNotice(`${list.length} students ${replace ? 'loaded' : 'added'}.`)
  }

  function save(nextStatus = status) {
    if (!validate()) {
      setNotice('Please fill in all required fields before saving.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (students.length === 0) {
      setNotice('Add at least one student before saving.')
      return
    }
    const saved = { ...sheet, status: nextStatus, updatedAt: new Date().toISOString() }
    actions.upsertSheet(saved)
    setStatus(nextStatus)
    setDirty(false)
    setNotice(nextStatus === 'final' ? 'Attendance finalized and saved.' : 'Attendance saved on this device.')
    if (sheetId !== initial?.id) router.replace(`/attendance/update/${sheetId}`)
  }

  const summary = summarize(sheet)

  return (
    <div className="flex flex-col gap-5">
      <Panel>
        <MetaForm mode={mode} meta={meta} options={options} errors={errors} onChange={updateMeta}>
          <div>
            <ErpButton className="w-full" onClick={loadStudents} disabled={readOnly}>
              Load Student
            </ErpButton>
          </div>
        </MetaForm>
        {notice && (
          <p role="status" className="mt-4 text-sm text-primary bg-accent rounded-sm px-3 py-2 leading-relaxed">
            {notice}
          </p>
        )}
      </Panel>

      {showRoster && !readOnly && students.length === 0 && (
        <Panel>
          <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
            <UsersRound className="size-5 text-primary" aria-hidden="true" />
            Student List
          </h2>
          <RosterBuilder
            defaultPrefix={profile.idPrefix}
            idLetters={DEPARTMENT_ID_PREFIX[meta.department]}
            hasStudents={students.length > 0}
            initialTab="range"
            onApply={applyRoster}
          />
        </Panel>
      )}

      {students.length > 0 && (
        <Panel className="flex flex-col gap-4">
          <div className="flex flex-col items-center gap-3">
            <p className="text-sm text-muted-foreground text-center" aria-live="polite">
              {`Total ${summary.total} · Present ${summary.present} · Absent ${summary.absent} · ${summary.rate.toFixed(1)}%`}
              {dirty && <span className="text-destructive font-medium">{' · Unsaved changes'}</span>}
              {readOnly && <span className="text-primary font-medium">{' · Finalized'}</span>}
            </p>
          </div>

          <AttendanceTable
            students={students}
            percentages={percentages}
            canRemove
            readOnly={readOnly}
            onChange={(i, patch) => {
              setStudents((cur) => cur.map((s, idx) => (idx === i ? { ...s, ...patch } : s)))
              setDirty(true)
            }}
            onRemove={(i) => {
              setStudents((cur) => cur.filter((_, idx) => idx !== i))
              setDirty(true)
            }}
            onSetAll={(st) => {
              setStudents((cur) => cur.map((s) => ({ ...s, status: st })))
              setDirty(true)
            }}
          />

          <div className="flex justify-center">
            <ErpButton variant="info" className="w-full max-w-xs" onClick={() => save()} disabled={readOnly}>
              Save Attendance
            </ErpButton>
          </div>

          <div className="flex flex-wrap gap-3">
            {!readOnly && !showRoster && (
              <ErpButton variant="outline" onClick={() => setShowRoster(true)}>
                <UsersRound className="size-4" aria-hidden="true" />
                Add / Edit Students
              </ErpButton>
            )}
            {mode === 'teacher' &&
              (readOnly ? (
                <ErpButton variant="outline" onClick={() => save('draft')}>
                  <Unlock className="size-4" aria-hidden="true" />
                  Reopen for Editing
                </ErpButton>
              ) : (
                <ErpButton variant="danger" onClick={() => save('final')}>
                  <Lock className="size-4" aria-hidden="true" />
                  Finalize Sheet
                </ErpButton>
              ))}
          </div>

          {showRoster && !readOnly && (
            <RosterBuilder
              defaultPrefix={profile.idPrefix}
              idLetters={DEPARTMENT_ID_PREFIX[meta.department]}
              hasStudents
              initialTab="single"
              onApply={applyRoster}
            />
          )}

          <div className="border-t border-border pt-4">
            {dirty ? (
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <CheckCircle2 className="size-4 text-info" aria-hidden="true" />
                Save attendance first — exports always use the saved copy so the teacher receives exactly what you see.
              </p>
            ) : (
              <ExportBar sheet={sheet} />
            )}
          </div>
        </Panel>
      )}
    </div>
  )
}
