'use client'

import { PageTitle } from '@/components/niter/erp-ui'
import { ModeGate } from '@/components/niter/mode-gate'
import { SheetEditor } from '@/components/niter/sheet-editor'

export default function AttendanceEntryPage() {
  return (
    <ModeGate>
      {(mode) => (
        <>
          <PageTitle>Class Attendance Entry</PageTitle>
          <SheetEditor mode={mode} />
        </>
      )}
    </ModeGate>
  )
}
