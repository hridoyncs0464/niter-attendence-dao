import {
  attendancePerformance,
  ATTENDANCE_ELIGIBILITY_THRESHOLD,
  averageAttendancePercentage,
  formatDate,
  type AttendanceHistoryItem,
  type StudentStat,
} from './roster'
import { EMPTY_META, type AttendanceSheet, type SheetMeta, type StudentRecord } from './types'

export const SCHEMA = 'niter-attendance/v1'
const INSTITUTE = 'National Institute of Textile Engineering and Research (NITER)'

/** Flat, ERP-friendly column names. One row per student per class. */
const COLUMNS = [
  'department',
  'program',
  'held_in',
  'course',
  'class_type',
  'time_slot',
  'schedule_date',
  'held_on_date',
  'room',
  'teacher_name',
  'taken_by',
  'sl_no',
  'student_id',
  'student_name',
  'status',
  'comment',
] as const

type FlatRow = Record<(typeof COLUMNS)[number], string | number>

const META_TO_COL: Record<keyof SheetMeta, (typeof COLUMNS)[number]> = {
  department: 'department',
  program: 'program',
  heldIn: 'held_in',
  course: 'course',
  classType: 'class_type',
  timeSlot: 'time_slot',
  scheduleDate: 'schedule_date',
  heldOnDate: 'held_on_date',
  room: 'room',
  teacherName: 'teacher_name',
  takenBy: 'taken_by',
}

export function toFlatRows(sheet: AttendanceSheet): FlatRow[] {
  return sheet.students.map((s, i) => {
    const row = {} as FlatRow
    for (const [metaKey, col] of Object.entries(META_TO_COL)) {
      row[col] = sheet.meta[metaKey as keyof SheetMeta] ?? ''
    }
    row.sl_no = i + 1
    row.student_id = s.id
    row.student_name = s.name
    row.status = s.status
    row.comment = withBatchNote(s)
    return row
  })
}

function withBatchNote(s: AttendanceSheet['students'][number]) {
  const notes = [
    s.section ? `Section ${s.section}` : '',
    s.oldBatch ? (s.batch ? `Old Batch (${s.batch})` : 'Old Batch') : '',
    s.comment,
  ].filter(Boolean)
  return notes.join(' - ')
}

export function fileBaseName(sheet: AttendanceSheet) {
  const [courseTitle, courseCodeValue = ''] = sheet.meta.course.split(':')
  const department = sheet.meta.program.trim() || initials(sheet.meta.department) || 'DEPT'
  const course = initials(courseTitle) || 'COURSE'
  const code = courseCodeValue.match(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*/)?.[0] ?? ''
  const section = sheet.meta.course.match(/\(([^)]+)\)\s*$/)?.[1] ?? ''
  const date = sheet.meta.heldOnDate || 'undated'
  return ['NITER', department, course, code, section, date].filter(Boolean).map(filenamePart).join('_')
}

function initials(value: string) {
  return value.trim().split(/[^A-Za-z0-9]+/).filter(Boolean).map((part) => part[0]).join('').toUpperCase()
}

function filenamePart(value: string) {
  return value.trim().replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '')
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function csvEscape(v: string | number) {
  const s = String(v ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function buildCsv(sheet: AttendanceSheet) {
  const rows = toFlatRows(sheet)
  const lines = [COLUMNS.join(','), ...rows.map((r) => COLUMNS.map((c) => csvEscape(r[c])).join(','))]
  return new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' })
}

export function buildJson(sheet: AttendanceSheet) {
  const payload = { schema: SCHEMA, exportedAt: new Date().toISOString(), sheet }
  return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
}

export async function buildXlsx(sheet: AttendanceSheet) {
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()
  const rows = toFlatRows(sheet)
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows, { header: [...COLUMNS] }), 'Attendance')
  const summary = summarize(sheet)
  const metaRows = [
    ['schema', SCHEMA],
    ['institute', INSTITUTE],
    ...Object.entries(META_TO_COL).map(([k, col]) => [col, sheet.meta[k as keyof SheetMeta]]),
    ['total_students', summary.total],
    ['present', summary.present],
    ['absent', summary.absent],
    ['status', sheet.status],
    ['exported_at', new Date().toISOString()],
  ]
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(metaRows), 'Meta')
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

export function summarize(sheet: AttendanceSheet) {
  const total = sheet.students.length
  const present = sheet.students.filter((s) => s.status === 'P').length
  return { total, present, absent: total - present, rate: total ? (present / total) * 100 : 0 }
}

export async function buildPdf(sheet: AttendanceSheet) {
  const { jsPDF } = await import('jspdf')
  const autoTable = (await import('jspdf-autotable')).default
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const w = doc.internal.pageSize.getWidth()

  doc.setFillColor(53, 35, 111)
  doc.rect(0, 0, w, 62, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('times', 'bold')
  doc.setFontSize(15)
  doc.text(INSTITUTE, w / 2, 28, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(
    sheet.status === 'final' ? 'Class Attendance Sheet (Finalized)' : 'Class Attendance Sheet',
    w / 2,
    46,
    { align: 'center' },
  )

  const m = sheet.meta
  const metaPairs: [string, string][] = [
    ['Department', m.department],
    ['Program', m.program],
    ['Held In', m.heldIn],
    ['Course', m.course],
    ['Class Type', m.classType],
    ['Time Slot', m.timeSlot],
    ['Schedule Date', formatDate(m.scheduleDate)],
    ['Held on Date', formatDate(m.heldOnDate)],
    ['Room', m.room],
    ['Teacher', m.teacherName],
    ['Taken By', m.takenBy],
  ].filter(([, v]) => v && v !== '—') as [string, string][]

  autoTable(doc, {
    startY: 76,
    body: metaPairs,
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 2, textColor: [31, 36, 48] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 90 } },
    margin: { left: 40, right: 40 },
  })

  const s = summarize(sheet)
  // @ts-expect-error lastAutoTable is attached by the plugin at runtime
  const afterMeta = (doc.lastAutoTable?.finalY ?? 140) + 10
  doc.setFontSize(9)
  doc.setTextColor(31, 36, 48)
  doc.text(
    `Total: ${s.total}    Present: ${s.present}    Absent: ${s.absent}    Attendance: ${s.rate.toFixed(1)}%`,
    40,
    afterMeta,
  )

  autoTable(doc, {
    startY: afterMeta + 8,
    head: [['Serial', 'Student ID', 'Student Name', 'Status']],
    body: sheet.students.map((st, i) => {
      const note = withBatchNote(st)
      return [i + 1, note ? `${st.id} (${note})` : st.id, st.name || '—', st.status === 'P' ? 'Present' : 'Absent']
    }),
    headStyles: { fillColor: [16, 40, 75], textColor: 255, fontSize: 9 },
    styles: { fontSize: 9, cellPadding: 4 },
    alternateRowStyles: { fillColor: [243, 243, 246] },
    columnStyles: { 0: { cellWidth: 42, halign: 'center' }, 3: { cellWidth: 56, halign: 'center' } },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 3 && data.cell.raw === 'Absent') {
        data.cell.styles.textColor = [225, 29, 72]
        data.cell.styles.fontStyle = 'bold'
      }
    },
    margin: { left: 40, right: 40 },
  })

  // @ts-expect-error lastAutoTable is attached by the plugin at runtime
  let y = (doc.lastAutoTable?.finalY ?? 400) + 50
  if (y > doc.internal.pageSize.getHeight() - 60) {
    doc.addPage()
    y = 80
  }
  doc.setDrawColor(120)
  doc.line(40, y, 200, y)
  doc.line(w - 200, y, w - 40, y)
  doc.setFontSize(9)
  doc.text('Prepared by', 40, y + 14)
  doc.text('Course Teacher Signature', w - 200, y + 14)
  doc.setFontSize(7)
  doc.setTextColor(110)
  doc.text(`Generated by NITER Attendance DAO · ${new Date().toLocaleString()} · ${SCHEMA}`, 40, doc.internal.pageSize.getHeight() - 20)

  return doc.output('blob')
}

export type ExportFormat = 'pdf' | 'xlsx' | 'csv' | 'json'

export async function buildFile(sheet: AttendanceSheet, format: ExportFormat) {
  const base = fileBaseName(sheet)
  const blob =
    format === 'pdf'
      ? await buildPdf(sheet)
      : format === 'xlsx'
        ? await buildXlsx(sheet)
        : format === 'csv'
          ? buildCsv(sheet)
          : buildJson(sheet)
  return { blob, filename: `${base}.${format}` }
}

export async function exportSheet(sheet: AttendanceSheet, format: ExportFormat) {
  const { blob, filename } = await buildFile(sheet, format)
  download(blob, filename)
}

export function shareMessage(sheet: AttendanceSheet) {
  const m = sheet.meta
  const s = summarize(sheet)
  const absentIds = sheet.students.filter((st) => st.status !== 'P').map((st) => st.id)
  return [
    'NITER Class Attendance',
    `Department: ${m.department} (${m.program})`,
    `Course: ${m.course}`,
    m.heldIn && `Held in: ${m.heldIn}`,
    `Date: ${m.heldOnDate}${m.timeSlot ? ` · ${m.timeSlot}` : ''}${m.room ? ` · ${m.room}` : ''}`,
    `Total ${s.total} · Present ${s.present} · Absent ${s.absent} · ${s.rate.toFixed(1)}%`,
    absentIds.length ? `Absent: ${absentIds.join(', ')}` : 'All present',
  ]
    .filter(Boolean)
    .join('\n')
}

export type ShareTarget = 'whatsapp' | 'gmail' | 'email'

/**
 * Web links cannot attach files, so on devices without file sharing the file is
 * downloaded and the app opens with the summary so the user can attach it.
 */
export async function shareTo(sheet: AttendanceSheet, format: ExportFormat, target: ShareTarget) {
  const { blob, filename } = await buildFile(sheet, format)
  const file = new File([blob], filename, { type: blob.type })
  const text = shareMessage(sheet)
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

  if (target === 'whatsapp' && isMobile && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: filename, text })
    return 'shared' as const
  }

  download(blob, filename)
  const subject = encodeURIComponent(`Attendance - ${sheet.meta.course} - ${sheet.meta.heldOnDate}`)
  const body = encodeURIComponent(`${text}\n\nAttached: ${filename}`)
  const url =
    target === 'whatsapp'
      ? `https://wa.me/?text=${body}`
      : target === 'gmail'
        ? `https://mail.google.com/mail/?view=cm&fs=1&su=${subject}&body=${body}`
        : `mailto:?subject=${subject}&body=${body}`
  if (target === 'email') window.location.href = url
  else window.open(url, '_blank', 'noopener,noreferrer')
  return 'opened' as const
}

export async function shareSheet(sheet: AttendanceSheet, format: ExportFormat) {
  const { blob, filename } = await buildFile(sheet, format)
  const file = new File([blob], filename, { type: blob.type })
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: filename, text: `Attendance: ${sheet.meta.course}` })
    return 'shared' as const
  }
  download(blob, filename)
  return 'downloaded' as const
}

export interface ReportExportOptions {
  title?: string
  totalClasses?: number
  startDate?: string
  endDate?: string
  history?: AttendanceHistoryItem[]
}

function reportDateRange(startDate = '', endDate = '') {
  if (startDate && endDate) return `${formatDate(startDate)} - ${formatDate(endDate)}`
  if (startDate) return `From ${formatDate(startDate)}`
  if (endDate) return `Through ${formatDate(endDate)}`
  return 'All dates'
}

export async function exportReport(
  course: string,
  stats: StudentStat[],
  format: 'pdf' | 'xlsx',
  options: ReportExportOptions = {},
) {
  const code = course.match(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*/)?.[0] ?? 'Course'
  const title = options.title ?? 'Course Attendance Report'
  const generatedAt = new Date()
  const range = reportDateRange(options.startDate, options.endDate)
  const classes = options.totalClasses ?? 0
  const average = averageAttendancePercentage(stats) ?? 0
  const belowThreshold = stats.filter((student) => student.percentage < ATTENDANCE_ELIGIBILITY_THRESHOLD).length
  const fileTitle = filenamePart(title.replace(/\s+/g, '_'))
  const filename = `NITER_Report_${filenamePart(code)}_${fileTitle}.${format}`

  if (format === 'xlsx') {
    const XLSX = await import('xlsx')
    const wb = XLSX.utils.book_new()
    const reportData = [
      ['Report', title],
      ['Course', course],
      ['Generated', generatedAt.toISOString()],
      ['Date range', range],
      ['Classes recorded', classes],
      ['Students in report', stats.length],
      ['Average attendance (%)', Number(average.toFixed(2))],
      [`Students below ${ATTENDANCE_ELIGIBILITY_THRESHOLD}%`, belowThreshold],
      [],
      ['Serial', 'Student ID', 'Student Name', 'Present / Total', 'Absent Classes', 'Attendance Percentage', 'Attendance Status'],
      ...stats.map((student, index) => [
        index + 1,
        student.id,
        student.name,
        `${student.present}/${student.total}`,
        student.total - student.present,
        Number(student.percentage.toFixed(2)),
        attendancePerformance(student.percentage),
      ]),
    ]
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(reportData), 'Report')
    if (options.history) {
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.aoa_to_sheet([
          ['Course', course],
          ['Student ID', stats[0]?.id ?? ''],
          ['Student Name', stats[0]?.name ?? ''],
          [],
          ['Date', 'Time Slot', 'Class Type', 'Room', 'Attendance'],
          ...options.history.map((item) => [
            item.date ? formatDate(item.date) : 'Undated',
            item.timeSlot,
            item.classType,
            item.room,
            item.status === 'P' ? 'Present' : 'Absent',
          ]),
        ]),
        'History',
      )
    }
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
    download(new Blob([out]), filename)
    return
  }

  const { jsPDF } = await import('jspdf')
  const autoTable = (await import('jspdf-autotable')).default
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
  const width = doc.internal.pageSize.getWidth()
  doc.setFillColor(53, 35, 111)
  doc.rect(0, 0, width, 72, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('times', 'bold')
  doc.setFontSize(15)
  doc.text(INSTITUTE, width / 2, 28, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`${title} — ${course}`, width / 2, 48, { align: 'center' })
  doc.text(`Generated ${generatedAt.toLocaleString()} · ${range}`, width / 2, 64, { align: 'center' })
  doc.setTextColor(31, 36, 48)
  doc.setFontSize(9)
  doc.text(
    `Classes: ${classes}    Students: ${stats.length}    Average: ${average.toFixed(2)}%    Below ${ATTENDANCE_ELIGIBILITY_THRESHOLD}%: ${belowThreshold}`,
    40,
    92,
  )
  autoTable(doc, {
    startY: 104,
    head: [['Serial', 'Student ID', 'Student Name', 'Present / Total', 'Absent', 'Attendance %', 'Status']],
    body: stats.map((student, i) => [
      i + 1,
      student.id,
      student.name || '—',
      `${student.present}/${student.total}`,
      student.total - student.present,
      `${student.percentage.toFixed(2)}%`,
      attendancePerformance(student.percentage),
    ]),
    headStyles: { fillColor: [16, 40, 75], textColor: 255, fontSize: 9 },
    styles: { fontSize: 8, cellPadding: 4 },
    alternateRowStyles: { fillColor: [243, 243, 246] },
  })
  if (options.history) {
    // @ts-expect-error lastAutoTable is attached by the plugin at runtime
    const startY = (doc.lastAutoTable?.finalY ?? 120) + 24
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text('Date-wise Attendance History', 40, startY)
    autoTable(doc, {
      startY: startY + 8,
      head: [['Date', 'Time Slot', 'Class Type', 'Room', 'Attendance']],
      body: options.history.map((item) => [
        item.date ? formatDate(item.date) : 'Undated',
        item.timeSlot,
        item.classType,
        item.room,
        item.status === 'P' ? 'Present' : 'Absent',
      ]),
      headStyles: { fillColor: [16, 40, 75], textColor: 255, fontSize: 9 },
      styles: { fontSize: 8, cellPadding: 4 },
      alternateRowStyles: { fillColor: [243, 243, 246] },
    })
  }
  download(doc.output('blob'), filename)
}

/* ---------- Import ---------- */

const COL_TO_META = Object.fromEntries(Object.entries(META_TO_COL).map(([k, v]) => [v, k])) as Record<
  string,
  keyof SheetMeta
>

function normalizeKey(k: string) {
  return k.trim().toLowerCase().replace(/[\s.]+/g, '_')
}

function rowsToSheetParts(rows: Record<string, unknown>[]) {
  const meta: SheetMeta = { ...EMPTY_META }
  const students: StudentRecord[] = []
  for (const raw of rows) {
    const row: Record<string, string> = {}
    for (const [k, v] of Object.entries(raw)) row[normalizeKey(k)] = String(v ?? '').trim()
    for (const [col, key] of Object.entries(COL_TO_META)) {
      if (!meta[key] && row[col]) meta[key] = row[col]
    }
    const id = row.student_id || row.id || row.studentid
    if (!id) continue
    const statusRaw = (row.status || 'P').toUpperCase()
    students.push({
      id,
      name: row.student_name || row.name || '',
      status: statusRaw.startsWith('A') ? 'A' : 'P',
      comment: row.comment || '',
    })
  }
  return { meta, students }
}

export async function parseImportFile(file: File): Promise<{ meta: SheetMeta; students: StudentRecord[] }> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.json')) {
    const data = JSON.parse(await file.text())
    const sheet = data?.sheet ?? data
    if (!sheet?.students || !Array.isArray(sheet.students)) throw new Error('This JSON file is not a NITER attendance export.')
    return {
      meta: { ...EMPTY_META, ...sheet.meta },
      students: sheet.students.map((s: Partial<StudentRecord>) => ({
        id: String(s.id ?? ''),
        name: String(s.name ?? ''),
        status: s.status === 'A' ? 'A' : 'P',
        comment: String(s.comment ?? ''),
      })),
    }
  }
  if (name.endsWith('.csv') || name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const XLSX = await import('xlsx')
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' })
    const ws = wb.Sheets['Attendance'] ?? wb.Sheets[wb.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' })
    const parts = rowsToSheetParts(rows)
    if (parts.students.length === 0) throw new Error('No student rows found. Expected a "student_id" column.')
    return parts
  }
  throw new Error('Unsupported file. Use a .json, .csv, or .xlsx file exported by this app.')
}
