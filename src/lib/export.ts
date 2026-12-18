import { File, Paths } from 'expo-file-system'
import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import { Linking, Platform } from 'react-native'
import * as XLSX from 'xlsx'
import {
  attendancePerformance,
  ATTENDANCE_ELIGIBILITY_THRESHOLD,
  averageAttendancePercentage,
  formatDate,
  type AttendanceHistoryItem,
  type StudentStat,
} from './roster'
import type { AttendanceSheet } from './types'

export type ExportFormat = 'pdf' | 'xlsx' | 'csv' | 'json'

export const FORMAT_LABELS: Record<ExportFormat, string> = {
  pdf: 'PDF',
  xlsx: 'Excel Sheet',
  csv: 'CSV',
  json: 'JSON',
}

const MIME: Record<ExportFormat, string> = {
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv',
  json: 'application/json',
}

const UTI: Record<ExportFormat, string> = {
  pdf: 'com.adobe.pdf',
  xlsx: 'org.openxmlformats.spreadsheetml.sheet',
  csv: 'public.comma-separated-values-text',
  json: 'public.json',
}

export function sheetStats(sheet: AttendanceSheet) {
  const total = sheet.students.length
  const present = sheet.students.filter((s) => s.status === 'P').length
  return { total, present, absent: total - present, rate: total ? (present / total) * 100 : 0 }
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

const META_ROWS = (sheet: AttendanceSheet): [string, string][] => [
  ['Department', sheet.meta.department],
  ['Program', sheet.meta.program],
  ['Held In', sheet.meta.heldIn],
  ['Course', sheet.meta.course],
  ['Class Type', sheet.meta.classType],
  ['Time Slot', sheet.meta.timeSlot],
  ['Schedule Date', formatDate(sheet.meta.scheduleDate)],
  ['Held on Date', formatDate(sheet.meta.heldOnDate)],
  ['Room Number', sheet.meta.room],
  ['Taken By', sheet.meta.takenBy],
  ['Send To (Teacher)', sheet.meta.teacherName],
]

const tableRows = (sheet: AttendanceSheet) =>
  sheet.students.map((s, i) => ({
    Serial: i + 1,
    'Student ID': s.id,
    Name: s.name,
    Section: s.section ?? '',
    'Old Batch': s.oldBatch ? s.batch || 'Yes' : '',
    Status: s.status === 'P' ? 'Present' : 'Absent',
  }))

export function toCsv(sheet: AttendanceSheet) {
  const esc = (v: unknown) => {
    const str = String(v ?? '')
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
  }
  const meta = META_ROWS(sheet).filter(([, v]) => v).map(([k, v]) => `${esc(k)},${esc(v)}`)
  const rows = tableRows(sheet)
  const header = Object.keys(rows[0] ?? { Serial: '', 'Student ID': '', Name: '', Section: '', 'Old Batch': '', Status: '' })
  const body = rows.map((r) => header.map((h) => esc(r[h as keyof typeof r])).join(','))
  return [...meta, '', header.join(','), ...body].join('\n')
}

export function toJson(sheet: AttendanceSheet) {
  const stats = sheetStats(sheet)
  return JSON.stringify(
    {
      format: 'niter-attendance/v1',
      exportedAt: new Date().toISOString(),
      sheet: {
        ...sheet.meta,
        status: sheet.status,
        summary: { total: stats.total, present: stats.present, absent: stats.absent, percentage: Number(stats.rate.toFixed(2)) },
        students: sheet.students.map((s, i) => ({
          serial: i + 1,
          studentId: s.id,
          name: s.name,
          section: s.section ?? null,
          oldBatch: s.oldBatch ? s.batch || true : false,
          status: s.status,
        })),
      },
    },
    null,
    2,
  )
}

export function toXlsxBase64(sheet: AttendanceSheet) {
  const ws = XLSX.utils.aoa_to_sheet([
    ['National Institute of Textile Engineering and Research (NITER)'],
    ['Class Attendance Sheet'],
    [],
    ...META_ROWS(sheet).filter(([, v]) => v),
    [],
  ])
  XLSX.utils.sheet_add_json(ws, tableRows(sheet), { origin: -1 })
  ws['!cols'] = [{ wch: 18 }, { wch: 18 }, { wch: 28 }, { wch: 10 }, { wch: 12 }, { wch: 10 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Attendance')
  return XLSX.write(wb, { type: 'base64', bookType: 'xlsx' }) as string
}

const escHtml = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function toHtml(sheet: AttendanceSheet) {
  const stats = sheetStats(sheet)
  const meta = META_ROWS(sheet)
    .filter(([, v]) => v)
    .map(([k, v]) => `<div class="m"><b>${escHtml(k)}:</b> ${escHtml(v)}</div>`)
    .join('')
  const rows = sheet.students
    .map(
      (s, i) => `<tr class="${i % 2 ? 'alt' : ''}">
        <td class="c">${i + 1}</td>
        <td><span class="id">${escHtml(s.id)}</span>${s.name ? `<br/><span class="nm">${escHtml(s.name.toUpperCase())}</span>` : ''}${
          s.oldBatch ? ` <span class="ob">Old Batch ${escHtml(s.batch ?? '')}</span>` : ''
        }</td>
        <td class="c">${escHtml(s.section ?? '')}</td>
        <td class="c ${s.status === 'P' ? 'p' : 'a'}">${s.status}</td>
      </tr>`,
    )
    .join('')
  return `<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<style>
  @page { margin: 24px; }
  body { font-family: Helvetica, Arial, sans-serif; color: #1f2937; font-size: 12px; }
  h1 { color: #34216b; font-family: Georgia, serif; font-size: 18px; margin: 0; }
  h2 { font-size: 13px; font-weight: normal; margin: 4px 0 12px; color: #4b5563; }
  .meta { display: flex; flex-wrap: wrap; gap: 4px 18px; margin-bottom: 10px; }
  .m { width: 46%; }
  .sum { margin: 8px 0; font-weight: bold; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #0f2747; color: #fff; padding: 6px; text-align: left; }
  td { border: 1px solid #d1d5db; padding: 5px 6px; }
  tr.alt td { background: #e6f4fb; }
  .c { text-align: center; }
  .id { color: #1d4ed8; font-weight: bold; }
  .nm { font-size: 10px; }
  .ob { font-size: 9px; color: #be123c; }
  .p { color: #0369a1; font-weight: bold; }
  .a { color: #be123c; font-weight: bold; }
</style></head><body>
  <h1>National Institute of Textile Engineering and Research (NITER)</h1>
  <h2>Class Attendance Sheet${sheet.status === 'final' ? ' (Final)' : ''}</h2>
  <div class="meta">${meta}</div>
  <div class="sum">Total ${stats.total} &middot; Present ${stats.present} &middot; Absent ${stats.absent} &middot; ${stats.rate.toFixed(1)}%</div>
  <table><thead><tr><th class="c">Serial</th><th>Student ID / Name</th><th class="c">Section</th><th class="c">Status</th></tr></thead>
  <tbody>${rows}</tbody></table>
</body></html>`
}

function downloadOnWeb(name: string, mime: string, data: string, base64 = false) {
  const bytes = base64 ? Uint8Array.from(atob(data), (c) => c.charCodeAt(0)) : data
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Writes the sheet in the chosen format and returns a local file URI (native) or null (web download). */
export async function createExportFile(sheet: AttendanceSheet, format: ExportFormat): Promise<string | null> {
  const name = `${fileBaseName(sheet)}.${format}`

  if (format === 'pdf') {
    const html = toHtml(sheet)
    if (Platform.OS === 'web') {
      const win = window.open('', '_blank')
      if (win) {
        win.document.write(html)
        win.document.close()
        win.focus()
        win.print()
      }
      return null
    }
    const { base64 } = await Print.printToFileAsync({ html, width: 595, height: 842, base64: true })
    if (!base64) throw new Error('PDF generation did not return file data.')
    const file = new File(Paths.cache, name)
    if (file.exists) file.delete()
    file.create()
    file.write(Uint8Array.from(atob(base64), (character) => character.charCodeAt(0)))
    return file.uri
  }

  const isBinary = format === 'xlsx'
  const content = format === 'xlsx' ? toXlsxBase64(sheet) : format === 'csv' ? toCsv(sheet) : toJson(sheet)

  if (Platform.OS === 'web') {
    downloadOnWeb(name, MIME[format], content, isBinary)
    return null
  }

  const file = new File(Paths.cache, name)
  if (file.exists) file.delete()
  file.create()
  if (isBinary) {
    file.write(Uint8Array.from(atob(content), (c) => c.charCodeAt(0)))
  } else {
    file.write(content)
  }
  return file.uri
}

/** Opens the system share sheet with the file attached (WhatsApp, Gmail, Drive, Bluetooth…). */
export async function shareFile(sheet: AttendanceSheet, format: ExportFormat, dialogTitle = 'Share attendance') {
  const uri = await createExportFile(sheet, format)
  if (!uri) return 'downloaded' as const
  if (!(await Sharing.isAvailableAsync())) return 'unavailable' as const
  await Sharing.shareAsync(uri, { mimeType: MIME[format], UTI: UTI[format], dialogTitle })
  return 'shared' as const
}

export function summaryText(sheet: AttendanceSheet) {
  const s = sheetStats(sheet)
  const absentIds = sheet.students.filter((st) => st.status === 'A').map((st) => st.id)
  return [
    'NITER Class Attendance',
    `Course: ${sheet.meta.course || '—'}`,
    `Date: ${formatDate(sheet.meta.heldOnDate)}${sheet.meta.timeSlot ? ` (${sheet.meta.timeSlot})` : ''}`,
    sheet.meta.room ? `Room: ${sheet.meta.room}` : '',
    `Total ${s.total} | Present ${s.present} | Absent ${s.absent} | ${s.rate.toFixed(1)}%`,
    absentIds.length ? `Absent: ${absentIds.join(', ')}` : 'Absent: none',
  ]
    .filter(Boolean)
    .join('\n')
}

export async function openWhatsApp(text: string) {
  const encoded = encodeURIComponent(text)
  const native = `whatsapp://send?text=${encoded}`
  if (Platform.OS !== 'web' && (await Linking.canOpenURL(native).catch(() => false))) {
    return Linking.openURL(native)
  }
  return Linking.openURL(`https://wa.me/?text=${encoded}`)
}

export function openGmail(subject: string, body: string) {
  const s = encodeURIComponent(subject)
  const b = encodeURIComponent(body)
  if (Platform.OS === 'web') {
    return Linking.openURL(`https://mail.google.com/mail/?view=cm&fs=1&su=${s}&body=${b}`)
  }
  return Linking.openURL(`mailto:?subject=${s}&body=${b}`)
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

function reportFilename(course: string, title: string, format: ExportFormat) {
  const code = course.match(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*/)?.[0] ?? 'Course'
  const safeTitle = title.trim().replace(/\s+/g, '_').replace(/[^\w.-]+/g, '-')
  return `NITER_Report_${filenamePart(code)}_${filenamePart(safeTitle)}.${format}`
}

function reportSummaryRows(course: string, stats: StudentStat[], options: ReportExportOptions, generatedAt: Date) {
  const average = averageAttendancePercentage(stats) ?? 0
  return [
    ['Report', options.title ?? 'Course Attendance Report'],
    ['Course', course],
    ['Generated', generatedAt.toISOString()],
    ['Date range', reportDateRange(options.startDate, options.endDate)],
    ['Classes recorded', options.totalClasses ?? 0],
    ['Students in report', stats.length],
    ['Average attendance (%)', Number(average.toFixed(2))],
    [`Students below ${ATTENDANCE_ELIGIBILITY_THRESHOLD}%`, stats.filter((student) => student.percentage < ATTENDANCE_ELIGIBILITY_THRESHOLD).length],
  ]
}

export function attendanceReportXlsxBase64(
  course: string,
  stats: StudentStat[],
  options: ReportExportOptions = {},
  generatedAt = new Date(),
) {
  const reportRows = [
    ...reportSummaryRows(course, stats, options, generatedAt),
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
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(reportRows), 'Report')
  if (options.history) {
    XLSX.utils.book_append_sheet(
      workbook,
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
  return XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' }) as string
}

export function buildAttendanceReportHtml(
  course: string,
  stats: StudentStat[],
  options: ReportExportOptions,
  generatedAt: Date,
) {
  const average = averageAttendancePercentage(stats) ?? 0
  const belowThreshold = stats.filter((student) => student.percentage < ATTENDANCE_ELIGIBILITY_THRESHOLD).length
  const rows = stats
    .map(
      (student, index) => `<tr class="${index % 2 ? 'alt' : ''}">
        <td>${index + 1}</td><td>${escHtml(student.id)}</td><td>${escHtml(student.name || '—')}</td>
        <td>${student.present}/${student.total}</td><td>${student.total - student.present}</td>
        <td>${student.percentage.toFixed(2)}%</td><td>${attendancePerformance(student.percentage)}</td>
      </tr>`,
    )
    .join('')
  const history = options.history
    ? `<h2>Date-wise Attendance History</h2><table><thead><tr><th>Date</th><th>Time Slot</th><th>Class Type</th><th>Room</th><th>Attendance</th></tr></thead><tbody>${options.history
        .map(
          (item, index) => `<tr class="${index % 2 ? 'alt' : ''}">
            <td>${item.date ? formatDate(item.date) : 'Undated'}</td><td>${escHtml(item.timeSlot)}</td>
            <td>${escHtml(item.classType)}</td><td>${escHtml(item.room)}</td><td>${item.status === 'P' ? 'Present' : 'Absent'}</td>
          </tr>`,
        )
        .join('')}</tbody></table>`
    : ''

  return `<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<style>
  @page { margin: 24px; }
  body { font-family: Helvetica, Arial, sans-serif; color: #1f2937; font-size: 11px; }
  h1 { color: #34216b; font-family: Georgia, serif; font-size: 18px; margin: 0; }
  h2 { font-size: 13px; margin: 18px 0 8px; }
  p { margin: 6px 0; }
  .summary { margin: 14px 0; font-weight: bold; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
  th { background: #0f2747; color: #fff; padding: 6px; text-align: left; }
  td { border: 1px solid #d1d5db; padding: 5px 6px; }
  tr.alt td { background: #f3f3f6; }
</style></head><body>
  <h1>National Institute of Textile Engineering and Research (NITER)</h1>
  <h2>${escHtml(options.title ?? 'Course Attendance Report')} — ${escHtml(course)}</h2>
  <p>Generated: ${escHtml(generatedAt.toLocaleString())} · Date range: ${escHtml(reportDateRange(options.startDate, options.endDate))}</p>
  <p class="summary">Classes: ${options.totalClasses ?? 0} · Students: ${stats.length} · Average: ${average.toFixed(2)}% · Below ${ATTENDANCE_ELIGIBILITY_THRESHOLD}%: ${belowThreshold}</p>
  <table><thead><tr><th>Serial</th><th>Student ID</th><th>Student Name</th><th>Present / Total</th><th>Absent</th><th>Attendance %</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>
  ${history}
</body></html>`
}

export async function exportAttendanceReport(
  course: string,
  stats: StudentStat[],
  format: 'pdf' | 'xlsx',
  options: ReportExportOptions = {},
): Promise<'shared' | 'downloaded' | 'printed' | 'unavailable'> {
  const generatedAt = new Date()
  const filename = reportFilename(course, options.title ?? 'Course_Report', format)

  if (format === 'xlsx') {
    const base64 = attendanceReportXlsxBase64(course, stats, options, generatedAt)
    if (Platform.OS === 'web') {
      downloadOnWeb(filename, MIME.xlsx, base64, true)
      return 'downloaded'
    }
    const file = new File(Paths.cache, filename)
    if (file.exists) file.delete()
    file.create()
    file.write(Uint8Array.from(atob(base64), (character) => character.charCodeAt(0)))
    if (!(await Sharing.isAvailableAsync())) return 'unavailable'
    await Sharing.shareAsync(file.uri, { mimeType: MIME.xlsx, UTI: UTI.xlsx, dialogTitle: options.title ?? 'Share attendance report' })
    return 'shared'
  }

  const html = buildAttendanceReportHtml(course, stats, options, generatedAt)
  if (Platform.OS === 'web') {
    const windowRef = window.open('', '_blank')
    if (!windowRef) throw new Error('The report window was blocked. Allow pop-ups and try again.')
    windowRef.document.write(html)
    windowRef.document.close()
    windowRef.focus()
    windowRef.print()
    return 'printed'
  }

  const { base64 } = await Print.printToFileAsync({ html, width: 842, height: 595, base64: true })
  if (!base64) throw new Error('PDF generation did not return file data.')
  const file = new File(Paths.cache, filename)
  if (file.exists) file.delete()
  file.create()
  file.write(Uint8Array.from(atob(base64), (character) => character.charCodeAt(0)))
  if (!(await Sharing.isAvailableAsync())) return 'unavailable'
  await Sharing.shareAsync(file.uri, { mimeType: MIME.pdf, UTI: UTI.pdf, dialogTitle: options.title ?? 'Share attendance report' })
  return 'shared'
}
