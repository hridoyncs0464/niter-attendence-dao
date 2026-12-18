import type { AttendanceSheet, StudentRecord } from './types'

const normalizeId = (id: string) => id.replace(/\s+/g, '').toUpperCase()

function splitId(id: string) {
  const match = id.trim().match(/^(.*?)(\d+)$/)
  if (!match) return null
  return { prefix: match[1], digits: match[2] }
}

/** Skip list accepts full IDs ("CS 2304005"), ID numbers ("2304005") or number ranges ("2304030-2304032"). */
export function parseSkipList(input: string): Set<string> {
  const result = new Set<string>()
  for (const part of input.split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean)) {
    const range = part.replace(/\s+/g, '').match(/^(\d+)-(\d+)$/)
    if (range) {
      const [a, b] = [Number(range[1]), Number(range[2])].sort((x, y) => x - y)
      for (let n = a; n <= b && n - a < 1000; n++) result.add(String(n))
    } else {
      result.add(normalizeId(part))
      const tail = splitId(part)?.digits
      if (tail && tail === part.replace(/\s+/g, '')) result.add(String(Number(tail)))
    }
  }
  return result
}

/** Builds every student ID from a start ID to an end ID, e.g. "CS 2304001" → "CS 2304060". */
export function generateIdRange(startId: string, endId: string, skip: Set<string>): StudentRecord[] {
  const a = splitId(startId)
  const b = splitId(endId)
  if (!a || !b || normalizeId(a.prefix) !== normalizeId(b.prefix)) return []
  const start = Number(a.digits)
  const end = Number(b.digits)
  if (end < start || end - start > 500) return []
  const width = Math.max(a.digits.length, b.digits.length)
  const out: StudentRecord[] = []
  for (let n = start; n <= end; n++) {
    const id = `${a.prefix}${String(n).padStart(width, '0')}`
    if (skip.has(normalizeId(id)) || skip.has(String(n))) continue
    out.push({ id, name: '', status: 'P', comment: '' })
  }
  return out
}

export const SECTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

/** Roll part = last 3 digits. With 4 sections: 001→A, 002→B, 003→C, 004→D, 005→A … */
export function sectionFor(idNumber: number, sections: number) {
  if (sections <= 1) return undefined
  const roll = idNumber % 1000
  return SECTION_LETTERS[(((roll - 1) % sections) + sections) % sections]
}

export interface PatternInput {
  startId: string
  endId: string
  secondId?: string
  thirdId?: string
  sections: number
  section: string
  skip: Set<string>
}

export interface PatternResult {
  students: StudentRecord[]
  step: number
  error?: string
  warning?: string
}

export function generateIdPattern(input: PatternInput): PatternResult {
  const a = splitId(input.startId)
  const b = splitId(input.endId)
  if (!a || !b || normalizeId(a.prefix) !== normalizeId(b.prefix)) {
    return { students: [], step: 1, error: 'Start ID and End ID must share the same prefix, e.g. CS 2304001 and CS 2304060.' }
  }
  const start = Number(a.digits)
  const end = Number(b.digits)
  if (end < start) return { students: [], step: 1, error: 'End ID must be after Start ID.' }
  if (end - start > 2000) return { students: [], step: 1, error: 'Range is too large (max 2000 IDs apart).' }

  let step = 1
  let warning: string | undefined
  const numberOf = (id?: string) => {
    if (!id?.trim()) return null
    const p = splitId(id)
    if (!p || normalizeId(p.prefix) !== normalizeId(a.prefix)) return NaN
    return Number(p.digits)
  }
  const second = numberOf(input.secondId)
  const third = numberOf(input.thirdId)
  if (second !== null) {
    if (Number.isNaN(second) || second <= start) {
      return { students: [], step: 1, error: '2nd ID must use the same prefix and come after Start ID.' }
    }
    step = second - start
    if (third !== null) {
      if (Number.isNaN(third) || third - second !== step) {
        warning = `3rd ID does not match the step of ${step}. Using step ${step} from Start ID and 2nd ID.`
      }
    }
  }

  const width = Math.max(a.digits.length, b.digits.length)
  const out: StudentRecord[] = []
  for (let n = start; n <= end; n += step) {
    const id = `${a.prefix}${String(n).padStart(width, '0')}`
    if (input.skip.has(normalizeId(id)) || input.skip.has(String(n))) continue
    const section = sectionFor(n, input.sections)
    if (input.section && section !== input.section) continue
    out.push({ id, name: '', status: 'P', comment: '', ...(section ? { section } : {}) })
    if (out.length >= 500) break
  }
  return { students: out, step, warning }
}

/** Accepts lines like "CS 2304020, Student Name" or tab-separated values. */
export function parsePastedList(input: string): StudentRecord[] {
  return input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [id, ...rest] = line.split(/\t|,|;/)
      return { id: id.trim(), name: rest.join(' ').trim(), status: 'P' as const, comment: '' }
    })
    .filter((s) => s.id.length > 0)
}

export function mergeStudents(existing: StudentRecord[], incoming: StudentRecord[]) {
  const seen = new Set(existing.map((s) => s.id.toLowerCase()))
  const added = incoming.filter((s) => {
    const key = s.id.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  return [...existing, ...added]
}

export function latestRosterForCourse(sheets: AttendanceSheet[], course: string, excludeId?: string) {
  const match = sheets
    .filter((s) => s.meta.course === course && s.id !== excludeId && s.students.length > 0)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  return match?.students.map((s) => ({ ...s, status: 'P' as const, comment: '' })) ?? null
}

export interface StudentStat {
  id: string
  name: string
  total: number
  present: number
  percentage: number
}

export const ATTENDANCE_ELIGIBILITY_THRESHOLD = 75

export type AttendancePerformance = 'Excellent' | 'Good' | 'At Risk' | 'Critical'

export interface AttendanceHistoryItem {
  sheetId: string
  date: string
  timeSlot: string
  classType: string
  room: string
  status: 'P' | 'A'
}

export function courseStats(sheets: AttendanceSheet[], course: string): StudentStat[] {
  const map = new Map<string, StudentStat>()
  for (const sheet of sheets.filter((s) => s.meta.course === course)) {
    for (const st of sheet.students) {
      const entry = map.get(st.id) ?? { id: st.id, name: st.name, total: 0, present: 0, percentage: 0 }
      entry.total += 1
      if (st.status === 'P') entry.present += 1
      if (!entry.name && st.name) entry.name = st.name
      map.set(st.id, entry)
    }
  }
  return [...map.values()]
    .map((e) => ({ ...e, percentage: e.total ? (e.present / e.total) * 100 : 0 }))
    .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
}

export function courseSheetsForReport(
  sheets: AttendanceSheet[],
  course: string,
  startDate = '',
  endDate = '',
) {
  if (!course || (startDate && endDate && startDate > endDate)) return []

  const seenSheetIds = new Set<string>()
  return sheets.filter((sheet) => {
    if (sheet.meta.course !== course || seenSheetIds.has(sheet.id)) return false
    const date = sheet.meta.heldOnDate
    if ((startDate || endDate) && !date) return false
    if (startDate && date < startDate) return false
    if (endDate && date > endDate) return false
    seenSheetIds.add(sheet.id)
    return true
  })
}

export function courseReportStats(sheets: AttendanceSheet[]): StudentStat[] {
  const students = new Map<string, StudentStat>()

  for (const sheet of sheets) {
    const countedInSheet = new Set<string>()
    for (const student of sheet.students) {
      const key = normalizeId(student.id)
      if (!key || countedInSheet.has(key)) continue
      countedInSheet.add(key)

      const entry = students.get(key) ?? { id: student.id.trim(), name: '', total: 0, present: 0, percentage: 0 }
      entry.total += 1
      if (student.status === 'P') entry.present += 1
      if (!entry.name && student.name.trim()) entry.name = student.name.trim()
      students.set(key, entry)
    }
  }

  return [...students.values()]
    .map((student) => ({ ...student, percentage: student.total ? (student.present / student.total) * 100 : 0 }))
    .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
}

export function studentAttendanceHistory(sheets: AttendanceSheet[], studentId: string): AttendanceHistoryItem[] {
  const key = normalizeId(studentId)
  return sheets
    .flatMap((sheet) => {
      const student = sheet.students.find((record) => normalizeId(record.id) === key)
      return student
        ? [{
            sheetId: sheet.id,
            date: sheet.meta.heldOnDate,
            timeSlot: sheet.meta.timeSlot,
            classType: sheet.meta.classType,
            room: sheet.meta.room,
            status: student.status,
          }]
        : []
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.sheetId.localeCompare(a.sheetId))
}

export function attendancePerformance(percentage: number): AttendancePerformance {
  if (percentage >= 90) return 'Excellent'
  if (percentage >= ATTENDANCE_ELIGIBILITY_THRESHOLD) return 'Good'
  if (percentage >= 50) return 'At Risk'
  return 'Critical'
}

export function averageAttendancePercentage(stats: StudentStat[]) {
  const totalRecords = stats.reduce((total, student) => total + student.total, 0)
  if (totalRecords === 0) return null
  const presentRecords = stats.reduce((total, student) => total + student.present, 0)
  return (presentRecords / totalRecords) * 100
}

export function formatDate(iso: string) {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-')
  return d && m && y ? `${d}/${m}/${y}` : iso
}

export function todayIso() {
  const d = new Date()
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10)
}
