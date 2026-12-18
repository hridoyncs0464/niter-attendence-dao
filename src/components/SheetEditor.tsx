import { router } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import {
  DEPARTMENT_ID_PREFIX,
  DEPARTMENT_PROGRAM,
  isCompleteHeldInSelection,
  REQUIRED,
  type FieldKey,
} from '../lib/config'
import { sheetStats } from '../lib/export'
import { courseStats, latestRosterForCourse, mergeStudents, todayIso } from '../lib/roster'
import { actions, newId, useAppState } from '../lib/store'
import { EMPTY_META, type AttendanceSheet, type Mode, type SheetMeta, type StudentRecord } from '../lib/types'
import { colors } from '../theme'
import { AttendanceList } from './AttendanceList'
import { MetaForm } from './MetaForm'
import { RosterBuilder } from './RosterBuilder'
import { ShareBar } from './ShareBar'
import { Button, Muted, Notice, Panel, Screen, SectionTitle, styles } from './ui'

export function SheetEditor({ initial, mode }: { initial?: AttendanceSheet; mode: Mode }) {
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
  const handleStudentChange = useCallback((index: number, patch: Partial<StudentRecord>) => {
    setStudents((current) => current.map((student, i) => (i === index ? { ...student, ...patch } : student)))
    setDirty(true)
  }, [])
  const handleStudentRemove = useCallback((index: number) => {
    setStudents((current) => current.filter((_, i) => i !== index))
    setDirty(true)
  }, [])
  const handleSetAll = useCallback((attendanceStatus: 'P' | 'A') => {
    setStudents((current) => current.map((student) => ({ ...student, status: attendanceStatus })))
    setDirty(true)
  }, [])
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
  const studentAttendanceKey = students.map(({ id, status: attendanceStatus }) => `${id.length}:${id}${attendanceStatus}`).join('|')

  const percentages = useMemo(() => {
    const others = sheets.filter((s) => s.id !== sheetId)
    const stats = courseStats([...others, { ...sheet, meta, students }], meta.course)
    return new Map(stats.map((s) => [s.id, s.percentage]))
    // Percentages depend on student IDs and statuses, not names.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheets, sheetId, meta.course, studentAttendanceKey])

  function validate() {
    const missing = new Set<FieldKey>(REQUIRED[mode].filter((k) => !meta[k]?.trim()))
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
    if (!validate()) {
      setNotice('Please fill in all required fields.')
      return
    }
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
    if (!validate()) return setNotice('Please fill in all required fields before saving.')
    if (students.length === 0) return setNotice('Add at least one student before saving.')
    actions.upsertSheet({ ...sheet, status: nextStatus, updatedAt: new Date().toISOString() })
    setStatus(nextStatus)
    setDirty(false)
    setNotice(nextStatus === 'final' ? 'Attendance finalized and saved.' : 'Attendance saved on this device.')
    if (sheetId !== initial?.id) router.replace({ pathname: '/update/[id]', params: { id: sheetId } })
  }

  const summary = sheetStats(sheet)

  return (
    <Screen>
      <Panel>
        <MetaForm mode={mode} meta={meta} options={options} errors={errors} onChange={updateMeta}>
          <Button title="Load Student" onPress={loadStudents} disabled={readOnly} />
        </MetaForm>
        {notice ? <Notice>{notice}</Notice> : null}
      </Panel>

      {showRoster && !readOnly && students.length === 0 && (
        <Panel>
          <SectionTitle icon="people-outline">Student List</SectionTitle>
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
        <Panel>
          <Text style={{ textAlign: 'center', color: colors.muted, fontSize: 14 }} accessibilityLiveRegion="polite">
            {`Total ${summary.total} · Present ${summary.present} · Absent ${summary.absent} · ${summary.rate.toFixed(1)}%`}
            {dirty && <Text style={{ color: colors.destructive, fontWeight: '600' }}>{' · Unsaved'}</Text>}
            {readOnly && <Text style={{ color: colors.primary, fontWeight: '600' }}>{' · Finalized'}</Text>}
          </Text>

          <AttendanceList
            students={students}
            percentages={percentages}
            readOnly={readOnly}
            onChange={handleStudentChange}
            onRemove={handleStudentRemove}
            onSetAll={handleSetAll}
          />

          <Button variant="info" icon="save-outline" title="Save Attendance" onPress={() => save()} disabled={readOnly} />

          <View style={styles.row}>
            {!readOnly && !showRoster && (
              <Button style={{ flexGrow: 1 }} variant="outline" icon="people-outline" title="Add / Edit Students" onPress={() => setShowRoster(true)} />
            )}
            {mode === 'teacher' &&
              (readOnly ? (
                <Button style={{ flexGrow: 1 }} variant="outline" icon="lock-open-outline" title="Reopen for Editing" onPress={() => save('draft')} />
              ) : (
                <Button style={{ flexGrow: 1 }} variant="danger" icon="lock-closed-outline" title="Finalize Sheet" onPress={() => save('final')} />
              ))}
          </View>

          {showRoster && !readOnly && (
            <RosterBuilder
              defaultPrefix={profile.idPrefix}
              idLetters={DEPARTMENT_ID_PREFIX[meta.department]}
              hasStudents
              initialTab="single"
              onApply={applyRoster}
            />
          )}

          <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14 }}>
            {dirty ? (
              <Muted>Save attendance first — shared files always use the saved copy so the teacher receives exactly what you see.</Muted>
            ) : (
              <ShareBar sheet={sheet} />
            )}
          </View>
        </Panel>
      )}
    </Screen>
  )
}
