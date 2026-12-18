'use client'

import { useState } from 'react'
import { ErpSelect, FieldLabel, PageTitle, Panel } from '@/components/niter/erp-ui'
import { ModeGate } from '@/components/niter/mode-gate'
import { SheetList } from '@/components/niter/sheet-list'
import { useAppState } from '@/lib/store'

export default function AttendanceUpdatePage() {
  return <ModeGate>{() => <UpdateList />}</ModeGate>
}

function UpdateList() {
  const { sheets } = useAppState()
  const [course, setCourse] = useState('')
  const courses = [...new Set(sheets.map((s) => s.meta.course).filter(Boolean))]
  const filtered = (course ? sheets.filter((s) => s.meta.course === course) : sheets)
    .slice()
    .sort((a, b) => (b.meta.heldOnDate || '').localeCompare(a.meta.heldOnDate || ''))

  return (
    <>
      <PageTitle>Class Attendance Update</PageTitle>
      <div className="flex flex-col gap-5">
        <Panel>
          <div className="max-w-xl">
            <FieldLabel htmlFor="filter-course">Choose Course</FieldLabel>
            <ErpSelect id="filter-course" value={course} onChange={(e) => setCourse(e.target.value)}>
              <option value="">All courses ({sheets.length})</option>
              {courses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </ErpSelect>
          </div>
        </Panel>
        <Panel>
          <SheetList sheets={filtered} />
        </Panel>
      </div>
    </>
  )
}
