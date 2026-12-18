'use client'

import { AttendanceReport } from '@/components/niter/attendance-report'
import { ModeGate } from '@/components/niter/mode-gate'

export default function ReportPage() {
  return <ModeGate>{() => <AttendanceReport />}</ModeGate>
}
