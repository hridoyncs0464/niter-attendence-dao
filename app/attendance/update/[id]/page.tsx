'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { PageTitle, Panel } from '@/components/niter/erp-ui'
import { ModeGate } from '@/components/niter/mode-gate'
import { SheetEditor } from '@/components/niter/sheet-editor'
import { useAppState } from '@/lib/store'
import type { Mode } from '@/lib/types'

export default function AttendanceUpdateDetailPage() {
  return <ModeGate>{(mode) => <Detail mode={mode} />}</ModeGate>
}

function Detail({ mode }: { mode: Mode }) {
  const { id } = useParams<{ id: string }>()
  const { sheets } = useAppState()
  const sheet = sheets.find((s) => s.id === id)

  return (
    <>
      <PageTitle
        action={
          <Link href="/attendance/update" className="text-sm text-primary font-medium hover:underline">
            All sheets
          </Link>
        }
      >
        Class Attendance Update
      </PageTitle>
      {sheet ? (
        <SheetEditor key={sheet.id} initial={sheet} mode={mode} />
      ) : (
        <Panel>
          <p className="text-sm text-muted-foreground">This attendance sheet was not found on this device.</p>
        </Panel>
      )}
    </>
  )
}
