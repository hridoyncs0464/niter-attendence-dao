'use client'

import { useMemo, useState } from 'react'
import {
  attendancePerformance,
  ATTENDANCE_ELIGIBILITY_THRESHOLD,
  averageAttendancePercentage,
  courseReportStats,
  courseSheetsForReport,
  formatDate,
  studentAttendanceHistory,
  type StudentStat,
} from '@/lib/roster'
import { exportReport, type ReportExportOptions } from '@/lib/export'
import { useAppState } from '@/lib/store'
import { cn } from '@/lib/utils'
import { ErpButton, ErpInput, ErpSelect, FieldLabel, Panel } from './erp-ui'

type StudentFilter = 'all' | 'below75' | 'above75'
type StudentSort = 'lowest' | 'highest' | 'id'
type ReportFormat = 'pdf' | 'xlsx'

export function AttendanceReport() {
  const { sheets } = useAppState()
  const courses = useMemo(() => [...new Set(sheets.map((sheet) => sheet.meta.course).filter(Boolean))], [sheets])
  const [course, setCourse] = useState('')
  const selectedCourse = courses.includes(course) ? course : (courses[0] ?? '')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [search, setSearch] = useState('')
  const [studentFilter, setStudentFilter] = useState<StudentFilter>('all')
  const [studentSort, setStudentSort] = useState<StudentSort>('lowest')
  const [format, setFormat] = useState<ReportFormat>('pdf')
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')

  const invalidDateRange = Boolean(startDate && endDate && startDate > endDate)
  const reportSheets = useMemo(
    () => courseSheetsForReport(sheets, selectedCourse, startDate, endDate),
    [sheets, selectedCourse, startDate, endDate],
  )
  const stats = useMemo(() => courseReportStats(reportSheets), [reportSheets])
  const visibleStats = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    const filtered = stats.filter((student) => {
      if (query && !student.id.toLocaleLowerCase().includes(query) && !student.name.toLocaleLowerCase().includes(query)) {
        return false
      }
      if (studentFilter === 'below75' && student.percentage >= ATTENDANCE_ELIGIBILITY_THRESHOLD) return false
      if (studentFilter === 'above75' && student.percentage < ATTENDANCE_ELIGIBILITY_THRESHOLD) return false
      return true
    })
    return filtered.sort((a, b) => {
      if (studentSort === 'lowest' && a.percentage !== b.percentage) return a.percentage - b.percentage
      if (studentSort === 'highest' && a.percentage !== b.percentage) return b.percentage - a.percentage
      return a.id.localeCompare(b.id, undefined, { numeric: true })
    })
  }, [stats, search, studentFilter, studentSort])

  const averageAttendance = averageAttendancePercentage(stats)
  const belowThreshold = stats.filter((student) => student.percentage < ATTENDANCE_ELIGIBILITY_THRESHOLD).length
  const selectedStudent = stats.find((student) => student.id === selectedStudentId) ?? null
  const selectedHistory = selectedStudent ? studentAttendanceHistory(reportSheets, selectedStudent.id) : []

  async function runExport(title: string, exportStats: StudentStat[], history?: ReturnType<typeof studentAttendanceHistory>) {
    if (!selectedCourse || exportStats.length === 0 || busy) return
    setBusy(title)
    setMessage('')
    const options: ReportExportOptions = { title, totalClasses: reportSheets.length, startDate, endDate, history }
    try {
      await exportReport(selectedCourse, exportStats, format, options)
      setMessage(`${title} exported as ${format === 'pdf' ? 'PDF' : 'Excel'}.`)
    } catch (error) {
      setMessage(`Report export failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Panel>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
          <div>
            <FieldLabel htmlFor="report-course" required>
              Choose Course
            </FieldLabel>
            <ErpSelect
              id="report-course"
              value={selectedCourse}
              disabled={courses.length === 0}
              onChange={(event) => {
                setCourse(event.target.value)
                setSelectedStudentId(null)
              }}
            >
              {courses.length === 0 ? <option value="">No courses recorded</option> : null}
              {courses.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </ErpSelect>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="report-start-date">Start Date</FieldLabel>
              <ErpInput id="report-start-date" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="report-end-date">End Date</FieldLabel>
              <ErpInput id="report-end-date" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
            </div>
          </div>
        </div>
        {invalidDateRange ? (
          <p role="alert" className="mt-3 text-sm text-destructive">
            Start Date must be on or before End Date.
          </p>
        ) : null}
      </Panel>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <SummaryCard label="Total Students" value={String(stats.length)} />
        <SummaryCard label="Total Classes Recorded" value={String(reportSheets.length)} />
        <SummaryCard label="Average Attendance" value={averageAttendance === null ? '—' : `${averageAttendance.toFixed(1)}%`} />
        <SummaryCard label="Students Below 75%" value={String(belowThreshold)} />
      </div>

      <Panel className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <FieldLabel htmlFor="report-search">Search by Student ID or Name</FieldLabel>
            <ErpInput
              id="report-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search students"
            />
          </div>
          <div>
            <FieldLabel htmlFor="report-student-filter">Attendance Filter</FieldLabel>
            <ErpSelect
              id="report-student-filter"
              value={studentFilter}
              onChange={(event) => setStudentFilter(event.target.value as StudentFilter)}
            >
              <option value="all">All Students</option>
              <option value="below75">Below 75%</option>
              <option value="above75">75% and Above</option>
            </ErpSelect>
          </div>
          <div>
            <FieldLabel htmlFor="report-sort">Sort Students</FieldLabel>
            <ErpSelect id="report-sort" value={studentSort} onChange={(event) => setStudentSort(event.target.value as StudentSort)}>
              <option value="lowest">Lowest Attendance</option>
              <option value="highest">Highest Attendance</option>
              <option value="id">Student ID</option>
            </ErpSelect>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {`${visibleStats.length} of ${stats.length} students · ${reportSheets.length} classes in range`}
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <FieldLabel htmlFor="report-export-format">Export Format</FieldLabel>
              <ErpSelect
                id="report-export-format"
                value={format}
                onChange={(event) => setFormat(event.target.value as ReportFormat)}
                className="h-10 w-32"
              >
                <option value="pdf">PDF</option>
                <option value="xlsx">Excel</option>
              </ErpSelect>
            </div>
            <ErpButton disabled={busy !== '' || stats.length === 0} onClick={() => runExport('Complete Course Report', stats)}>
              {busy === 'Complete Course Report' ? 'Preparing…' : 'Complete Course'}
            </ErpButton>
            <ErpButton
              variant="outline"
              disabled={busy !== '' || visibleStats.length === 0}
              onClick={() => runExport('Filtered Student Report', visibleStats)}
            >
              {busy === 'Filtered Student Report' ? 'Preparing…' : 'Filtered Students'}
            </ErpButton>
            <ErpButton
              variant="outline"
              disabled={busy !== '' || belowThreshold === 0}
              onClick={() =>
                runExport(
                  'At-Risk Student Report',
                  stats.filter((student) => student.percentage < ATTENDANCE_ELIGIBILITY_THRESHOLD),
                )
              }
            >
              {busy === 'At-Risk Student Report' ? 'Preparing…' : 'At-Risk Students'}
            </ErpButton>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Performance categories are separate from the 75% eligibility threshold: Excellent 90–100%, Good 75–89.99%, At Risk
          50–74.99%, and Critical below 50%.
        </p>

        {stats.length === 0 ? (
          <p className="rounded-sm border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
            {courses.length === 0
              ? 'Save attendance for a course to see its report.'
              : invalidDateRange
                ? 'Correct the date range to view attendance.'
                : 'No attendance records were found for this course and date range. Students without records are excluded from averages and eligibility counts.'}
          </p>
        ) : visibleStats.length === 0 ? (
          <p className="rounded-sm border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
            No students match the current search and filter.
          </p>
        ) : (
          <>
            <div className="md:hidden flex flex-col gap-2">
              {visibleStats.map((student) => (
                <button
                  type="button"
                  key={student.id}
                  onClick={() => setSelectedStudentId(student.id)}
                  className="rounded-sm border border-border bg-card p-3 text-left hover:border-primary focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block font-semibold text-nav-active">{student.id}</span>
                      <span className="block truncate text-sm text-muted-foreground">{student.name || 'Name not available'}</span>
                    </span>
                    <PerformanceBadge percentage={student.percentage} />
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <MiniStat label="Present / Total" value={`${student.present} / ${student.total}`} />
                    <MiniStat label="Absent" value={String(student.total - student.present)} />
                    <MiniStat label="Attendance" value={`${student.percentage.toFixed(2)}%`} />
                  </div>
                  {student.percentage < ATTENDANCE_ELIGIBILITY_THRESHOLD ? (
                    <span className="mt-2 block text-xs font-medium text-destructive">Below 75% eligibility threshold</span>
                  ) : null}
                </button>
              ))}
            </div>
            <div className="hidden overflow-x-auto rounded-sm border border-border md:block">
              <table className="w-full min-w-[850px] text-sm">
                <thead className="bg-navy text-navy-foreground">
                  <tr>
                    {['Student ID', 'Student Name', 'Present / Total Classes', 'Absent Classes', 'Attendance Percentage', 'Attendance Status'].map(
                      (heading) => (
                        <th key={heading} scope="col" className="px-3 py-2.5 text-left font-medium">
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {visibleStats.map((student, index) => (
                    <tr
                      key={student.id}
                      tabIndex={0}
                      aria-label={`View attendance report for ${student.id}${student.name ? `, ${student.name}` : ''}`}
                      onClick={() => setSelectedStudentId(student.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          setSelectedStudentId(student.id)
                        }
                      }}
                      className={cn(
                        'cursor-pointer border-t border-border focus-visible:outline-2 focus-visible:outline-primary',
                        index % 2 === 1 ? 'bg-info/15' : 'bg-card',
                      )}
                    >
                      <td className="px-3 py-2 font-medium text-nav-active">{student.id}</td>
                      <td className="px-3 py-2">{student.name || '—'}</td>
                      <td className="px-3 py-2 tabular-nums">{`${student.present} / ${student.total}`}</td>
                      <td className="px-3 py-2 tabular-nums">{student.total - student.present}</td>
                      <td className="px-3 py-2 tabular-nums">{`${student.percentage.toFixed(2)}%`}</td>
                      <td className="px-3 py-2">
                        <PerformanceBadge percentage={student.percentage} />
                        {student.percentage < ATTENDANCE_ELIGIBILITY_THRESHOLD ? (
                          <span className="ml-2 text-xs font-medium text-destructive">Below 75%</span>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {message ? <p role="status" className="text-sm text-primary">{message}</p> : null}
      </Panel>

      {selectedStudent ? (
        <StudentDetail
          course={selectedCourse}
          student={selectedStudent}
          history={selectedHistory}
          onClose={() => setSelectedStudentId(null)}
          onExport={(title, history) => runExport(title, [selectedStudent], history)}
          format={format}
          busy={busy}
        />
      ) : null}
    </div>
  )
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Panel className="flex min-h-24 flex-col justify-between gap-2 p-3 md:p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-xl font-bold tabular-nums text-primary md:text-2xl">{value}</p>
    </Panel>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <span>
      <span className="block text-muted-foreground">{label}</span>
      <span className="font-semibold tabular-nums text-foreground">{value}</span>
    </span>
  )
}

function PerformanceBadge({ percentage }: { percentage: number }) {
  const status = attendancePerformance(percentage)
  const classes =
    status === 'Excellent'
      ? 'bg-emerald-100 text-emerald-800'
      : status === 'Good'
        ? 'bg-primary/10 text-primary'
        : status === 'At Risk'
          ? 'bg-amber-100 text-amber-900'
          : 'bg-destructive/10 text-destructive'
  return <span className={cn('inline-flex rounded-sm px-2 py-1 text-xs font-semibold', classes)}>{status}</span>
}

function StudentDetail({
  course,
  student,
  history,
  onClose,
  onExport,
  format,
  busy,
}: {
  course: string
  student: StudentStat
  history: ReturnType<typeof studentAttendanceHistory>
  onClose: () => void
  onExport: (title: string, history: ReturnType<typeof studentAttendanceHistory>) => void
  format: ReportFormat
  busy: string
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-report-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col gap-4 overflow-y-auto rounded-md border border-border bg-card p-4 shadow-xl md:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="student-report-title" className="text-lg font-bold text-primary">Individual Student Report</h2>
            <p className="text-sm text-muted-foreground">{course}</p>
          </div>
          <ErpButton variant="outline" className="h-9 px-3" onClick={onClose}>Close</ErpButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <SummaryCard label="Student ID" value={student.id} />
          <SummaryCard label="Student Name" value={student.name || 'Not available'} />
          <SummaryCard label="Total Classes" value={String(student.total)} />
          <SummaryCard label="Present" value={String(student.present)} />
          <SummaryCard label="Absent" value={String(student.total - student.present)} />
          <SummaryCard label="Attendance" value={`${student.percentage.toFixed(2)}%`} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-foreground">Date-wise Attendance History</h3>
          <ErpButton
            variant="outline"
            disabled={busy !== ''}
            onClick={() => onExport('Individual Student Report', history)}
          >
            {busy === 'Individual Student Report' ? 'Preparing…' : `Export ${format === 'pdf' ? 'PDF' : 'Excel'}`}
          </ErpButton>
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">No attendance records for this student in the selected date range.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {history.map((item) => (
              <li key={item.sheetId} className="flex items-center justify-between gap-3 rounded-sm border border-border p-3">
                <span className="min-w-0">
                  <span className="block font-medium">{item.date ? formatDate(item.date) : 'Undated class'}</span>
                  <span className="block text-xs text-muted-foreground">
                    {[item.timeSlot, item.classType, item.room].filter(Boolean).join(' · ') || course}
                  </span>
                </span>
                <span
                  className={cn(
                    'shrink-0 rounded-sm px-2 py-1 text-xs font-semibold',
                    item.status === 'P' ? 'bg-emerald-100 text-emerald-800' : 'bg-destructive/10 text-destructive',
                  )}
                >
                  {item.status === 'P' ? 'Present' : 'Absent'}
                </span>
              </li>
            ))}
          </ol>
        )}
        <p className="text-xs text-muted-foreground">Attendance categories: {attendancePerformance(student.percentage)}. The eligibility threshold is 75%.</p>
      </section>
    </div>
  )
}
