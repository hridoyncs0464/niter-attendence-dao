import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { useMemo, useState } from 'react'
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import {
  attendancePerformance,
  ATTENDANCE_ELIGIBILITY_THRESHOLD,
  averageAttendancePercentage,
  courseReportStats,
  courseSheetsForReport,
  formatDate,
  studentAttendanceHistory,
  type StudentStat,
} from '../lib/roster'
import { exportAttendanceReport, type ReportExportOptions } from '../lib/export'
import { useAppState } from '../lib/store'
import { colors } from '../theme'
import { Button, Field, Input, Muted, Notice, Panel, Screen, Select, styles } from './ui'

type StudentFilter = 'all' | 'below75' | 'above75'
type StudentSort = 'lowest' | 'highest' | 'id'
type ReportFormat = 'pdf' | 'xlsx'

const REPORT_FORMATS = [
  { value: 'pdf', label: 'PDF' },
  { value: 'xlsx', label: 'Excel' },
]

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
      const result = await exportAttendanceReport(selectedCourse, exportStats, format, options)
      setMessage(
        result === 'shared'
          ? `${title} shared.`
          : result === 'printed'
            ? `${title} opened in the print dialog.`
            : result === 'unavailable'
              ? 'Sharing is not available on this device.'
              : `${title} downloaded.`,
      )
    } catch (error) {
      setMessage(`Report export failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setBusy('')
    }
  }

  return (
    <Screen>
      <Panel style={{ gap: 12 }}>
        <Field label="Choose Course" required={courses.length > 0}>
          <Select
            title="Choose Course"
            value={selectedCourse}
            options={courses.length ? courses : ['No courses recorded']}
            disabled={courses.length === 0}
            onChange={(value) => {
              setCourse(value)
              setSelectedStudentId(null)
            }}
          />
        </Field>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <DateRangeField label="Start Date" value={startDate} onChange={setStartDate} />
          </View>
          <View style={{ flex: 1 }}>
            <DateRangeField label="End Date" value={endDate} onChange={setEndDate} />
          </View>
        </View>
        {invalidDateRange ? <Notice tone="error">Start Date must be on or before End Date.</Notice> : null}
      </Panel>

      <View style={s.summaryGrid}>
        <SummaryCard label="Total Students" value={String(stats.length)} />
        <SummaryCard label="Total Classes" value={String(reportSheets.length)} />
        <SummaryCard label="Average Attendance" value={averageAttendance === null ? '—' : `${averageAttendance.toFixed(1)}%`} />
        <SummaryCard label="Below 75%" value={String(belowThreshold)} />
      </View>

      <Panel>
        <View style={{ gap: 12 }}>
          <Field label="Search by Student ID or Name">
            <Input value={search} onChangeText={setSearch} placeholder="Search students" accessibilityLabel="Search students" />
          </Field>
          <Field label="Attendance Filter">
            <Select
              title="Attendance Filter"
              value={studentFilter}
              options={[
                { label: 'All Students', value: 'all' },
                { label: 'Below 75%', value: 'below75' },
                { label: '75% and Above', value: 'above75' },
              ]}
              onChange={(value) => setStudentFilter(value as StudentFilter)}
            />
          </Field>
          <Field label="Sort Students">
            <Select
              title="Sort Students"
              value={studentSort}
              options={[
                { label: 'Lowest Attendance', value: 'lowest' },
                { label: 'Highest Attendance', value: 'highest' },
                { label: 'Student ID', value: 'id' },
              ]}
              onChange={(value) => setStudentSort(value as StudentSort)}
            />
          </Field>
          <Field label="Export Format">
            <Select title="Export Format" value={format} options={REPORT_FORMATS} onChange={(value) => setFormat(value as ReportFormat)} />
          </Field>
          <View style={styles.row}>
            <Button
              style={{ flexGrow: 1 }}
              title="Complete Course"
              disabled={busy !== '' || stats.length === 0}
              onPress={() => runExport('Complete Course Report', stats)}
            />
            <Button
              style={{ flexGrow: 1 }}
              variant="outline"
              title="Filtered Students"
              disabled={busy !== '' || visibleStats.length === 0}
              onPress={() => runExport('Filtered Student Report', visibleStats)}
            />
            <Button
              style={{ flexGrow: 1 }}
              variant="outline"
              title="At-Risk Students"
              disabled={busy !== '' || belowThreshold === 0}
              onPress={() =>
                runExport(
                  'At-Risk Student Report',
                  stats.filter((student) => student.percentage < ATTENDANCE_ELIGIBILITY_THRESHOLD),
                )
              }
            />
          </View>
          <Muted>
            {`${visibleStats.length} of ${stats.length} students · ${reportSheets.length} classes in range. `}
            Performance: Excellent 90–100%, Good 75–89.99%, At Risk 50–74.99%, Critical below 50%. The eligibility threshold is 75%.
          </Muted>
          {message ? <Notice>{message}</Notice> : null}
        </View>
      </Panel>

      {stats.length === 0 ? (
        <Panel>
          <Muted>
            {courses.length === 0
              ? 'Save attendance for a course to see its report.'
              : invalidDateRange
                ? 'Correct the date range to view attendance.'
                : 'No attendance records were found for this course and date range. Students without records are excluded from averages and eligibility counts.'}
          </Muted>
        </Panel>
      ) : visibleStats.length === 0 ? (
        <Panel>
          <Muted>No students match the current search and filter.</Muted>
        </Panel>
      ) : (
        <Panel style={{ gap: 10 }}>
          {visibleStats.map((student) => (
            <Pressable
              key={student.id}
              accessibilityRole="button"
              accessibilityLabel={`View attendance report for ${student.id}${student.name ? `, ${student.name}` : ''}`}
              onPress={() => setSelectedStudentId(student.id)}
              style={({ pressed }) => [s.studentCard, pressed && { borderColor: colors.primary }]}
            >
              <View style={s.studentHeader}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.studentId}>{student.id}</Text>
                  <Text style={s.studentName}>{student.name || 'Name not available'}</Text>
                </View>
                <PerformanceBadge percentage={student.percentage} />
              </View>
              <View style={s.metrics}>
                <Metric label="Present / Total" value={`${student.present} / ${student.total}`} />
                <Metric label="Absent" value={String(student.total - student.present)} />
                <Metric label="Attendance" value={`${student.percentage.toFixed(2)}%`} />
              </View>
              {student.percentage < ATTENDANCE_ELIGIBILITY_THRESHOLD ? (
                <Text style={s.thresholdNotice}>Below 75% eligibility threshold</Text>
              ) : null}
            </Pressable>
          ))}
        </Panel>
      )}

      <Modal visible={Boolean(selectedStudent)} transparent animationType="none" onRequestClose={() => setSelectedStudentId(null)}>
        {selectedStudent ? (
          <View style={s.modalBackdrop}>
            <ScrollView style={s.modalContent} contentContainerStyle={s.modalContentInner}>
              <View style={s.detailHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={s.detailTitle}>Individual Student Report</Text>
                  <Muted>{selectedCourse}</Muted>
                </View>
                <Button compact variant="outline" title="Close" onPress={() => setSelectedStudentId(null)} />
              </View>
              <View style={s.summaryGrid}>
                <SummaryCard label="Student ID" value={selectedStudent.id} />
                <SummaryCard label="Student Name" value={selectedStudent.name || 'Not available'} />
                <SummaryCard label="Total Classes" value={String(selectedStudent.total)} />
                <SummaryCard label="Present" value={String(selectedStudent.present)} />
                <SummaryCard label="Absent" value={String(selectedStudent.total - selectedStudent.present)} />
                <SummaryCard label="Attendance" value={`${selectedStudent.percentage.toFixed(2)}%`} />
              </View>
              <View style={s.detailHeader}>
                <Text style={s.sectionTitle}>Date-wise Attendance History</Text>
                <Button
                  compact
                  title={`Export ${format === 'pdf' ? 'PDF' : 'Excel'}`}
                  disabled={busy !== ''}
                  onPress={() => runExport('Individual Student Report', [selectedStudent], selectedHistory)}
                />
              </View>
              {selectedHistory.length === 0 ? (
                <Muted>No attendance records for this student in the selected date range.</Muted>
              ) : (
                <View style={{ gap: 8 }}>
                  {selectedHistory.map((item) => (
                    <View key={item.sheetId} style={s.historyItem}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.historyDate}>{item.date ? formatDate(item.date) : 'Undated class'}</Text>
                        <Text style={s.historyMeta}>
                          {[item.timeSlot, item.classType, item.room].filter(Boolean).join(' · ') || selectedCourse}
                        </Text>
                      </View>
                      <Text style={[s.historyStatus, item.status === 'P' ? s.present : s.absent]}>
                        {item.status === 'P' ? 'Present' : 'Absent'}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
              <Muted>{`Performance: ${attendancePerformance(selectedStudent.percentage)}. Eligibility threshold: 75%.`}</Muted>
            </ScrollView>
          </View>
        ) : null}
      </Modal>
    </Screen>
  )
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.summaryCard}>
      <Text style={s.summaryLabel} numberOfLines={1}>{label}</Text>
      <Text style={s.summaryValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    </View>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={s.metricLabel}>{label}</Text>
      <Text style={s.metricValue}>{value}</Text>
    </View>
  )
}

function PerformanceBadge({ percentage }: { percentage: number }) {
  const status = attendancePerformance(percentage)
  const backgroundColor =
    status === 'Excellent'
      ? '#dcfce7'
      : status === 'Good'
        ? colors.accent
        : status === 'At Risk'
          ? '#fef3c7'
          : '#fee2e2'
  const color =
    status === 'Excellent'
      ? '#166534'
      : status === 'Good'
        ? colors.primary
        : status === 'At Risk'
          ? '#92400e'
          : colors.destructive
  return <Text style={[s.badge, { backgroundColor, color }]}>{status}</Text>
}

function DateRangeField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [iosPickerVisible, setIosPickerVisible] = useState(false)
  const date = parseDate(value)

  function openPicker() {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: date,
        mode: 'date',
        onValueChange: (_event, selectedDate) => {
          if (selectedDate) onChange(formatDateInput(selectedDate))
        },
      })
    } else {
      setIosPickerVisible(true)
    }
  }

  if (Platform.OS === 'web') {
    return (
      <Field label={label}>
        <Input
          value={value}
          onChangeText={onChange}
          placeholder="YYYY-MM-DD"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          accessibilityLabel={label}
        />
      </Field>
    )
  }

  return (
    <Field label={label}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || 'Any date'}`}
        accessibilityHint="Open date picker"
        onPress={openPicker}
        style={[styles.input, styles.select]}
      >
        <Text style={{ flex: 1, color: value ? colors.foreground : colors.muted, fontSize: 16 }}>
          {value ? formatDate(value) : 'Any date'}
        </Text>
        <Text style={{ color: colors.primary }}>▦</Text>
      </Pressable>
      {Platform.OS === 'ios' && iosPickerVisible ? (
        <DateTimePicker
          value={date}
          mode="date"
          display="inline"
          onValueChange={(_event, selectedDate) => {
            if (selectedDate) onChange(formatDateInput(selectedDate))
            setIosPickerVisible(false)
          }}
          onDismiss={() => setIosPickerVisible(false)}
        />
      ) : null}
      {value ? <Button compact variant="outline" title="Clear" onPress={() => onChange('')} /> : null}
    </Field>
  )
}

function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : new Date()
}

function formatDateInput(value: Date) {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const s = {
  summaryGrid: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8 },
  summaryCard: {
    flexBasis: '48%' as const,
    flexGrow: 1,
    minWidth: 132,
    minHeight: 76,
    justifyContent: 'space-between' as const,
    gap: 6,
    padding: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 5,
  },
  summaryLabel: { color: colors.muted, fontSize: 11, fontWeight: '500' as const },
  summaryValue: { color: colors.primary, fontSize: 18, fontWeight: '700' as const },
  studentCard: { gap: 10, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 5, backgroundColor: colors.card },
  studentHeader: { flexDirection: 'row' as const, alignItems: 'flex-start' as const, gap: 8 },
  studentId: { color: colors.link, fontSize: 15, fontWeight: '700' as const },
  studentName: { color: colors.muted, fontSize: 13 },
  metrics: { flexDirection: 'row' as const, gap: 6 },
  metricLabel: { color: colors.muted, fontSize: 10 },
  metricValue: { color: colors.foreground, fontSize: 13, fontWeight: '600' as const },
  thresholdNotice: { color: colors.destructive, fontSize: 11, fontWeight: '600' as const },
  badge: { overflow: 'hidden' as const, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 5, fontSize: 11, fontWeight: '700' as const },
  modalBackdrop: { flex: 1, justifyContent: 'center' as const, backgroundColor: 'rgba(0,0,0,0.5)', padding: 12 },
  modalContent: { maxHeight: '92%' as const, backgroundColor: colors.background, borderRadius: 8 },
  modalContentInner: { gap: 14, padding: 16 },
  detailHeader: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, gap: 10 },
  detailTitle: { color: colors.primary, fontSize: 18, fontWeight: '700' as const },
  sectionTitle: { color: colors.foreground, fontSize: 15, fontWeight: '700' as const },
  historyItem: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, padding: 10, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 5 },
  historyDate: { color: colors.foreground, fontSize: 14, fontWeight: '600' as const },
  historyMeta: { color: colors.muted, fontSize: 11 },
  historyStatus: { overflow: 'hidden' as const, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 5, fontSize: 11, fontWeight: '700' as const },
  present: { backgroundColor: '#dcfce7', color: '#166534' },
  absent: { backgroundColor: '#fee2e2', color: colors.destructive },
}
