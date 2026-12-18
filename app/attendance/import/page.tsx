'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileUp } from 'lucide-react'
import { ErpButton, PageTitle, Panel } from '@/components/niter/erp-ui'
import { ModeGate } from '@/components/niter/mode-gate'
import { parseImportFile } from '@/lib/export'
import { actions, newId } from '@/lib/store'

export default function ImportPage() {
  return (
    <ModeGate>
      {(mode) =>
        mode === 'teacher' ? (
          <Importer />
        ) : (
          <>
            <PageTitle>Import File</PageTitle>
            <Panel>
              <p className="text-sm text-muted-foreground">Importing student files is available in Teacher Mode.</p>
            </Panel>
          </>
        )
      }
    </ModeGate>
  )
}

function Importer() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handle(file: File | undefined) {
    if (!file) return
    setError('')
    setBusy(true)
    try {
      const { meta, students } = await parseImportFile(file)
      if (students.length === 0) throw new Error('No students were found in this file.')
      const now = new Date().toISOString()
      const id = newId()
      actions.upsertSheet({ id, createdAt: now, updatedAt: now, mode: 'teacher', status: 'draft', source: 'imported', meta, students })
      router.push(`/attendance/update/${id}`)
    } catch (err) {
      setError((err as Error).message || 'Could not read this file.')
      setBusy(false)
    }
  }

  return (
    <>
      <PageTitle>Import Student File</PageTitle>
      <Panel className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground leading-relaxed text-pretty">
          Upload the JSON, CSV, or Excel file a student exported from this app. It opens as an editable draft so you can
          complete the academic information, remove students, then finalize. PDFs are for reading only and can&apos;t be imported —
          ask students to also share the JSON or Excel file.
        </p>
        <label className="flex flex-col items-center justify-center gap-3 rounded-md border-2 border-dashed border-primary/40 bg-accent/40 px-4 py-10 text-center cursor-pointer hover:border-primary focus-within:outline-2 focus-within:outline-primary">
          <FileUp className="size-8 text-primary" aria-hidden="true" />
          <span className="font-semibold text-primary">{busy ? 'Reading file…' : 'Choose a file to import'}</span>
          <span className="text-xs text-muted-foreground">.json, .csv, .xlsx</span>
          <input
            type="file"
            accept=".json,.csv,.xlsx,.xls,application/json,text/csv"
            className="sr-only"
            disabled={busy}
            onChange={(e) => handle(e.target.files?.[0])}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div>
          <ErpButton variant="outline" onClick={() => router.push('/attendance/update')}>
            Back to saved sheets
          </ErpButton>
        </div>
      </Panel>
    </>
  )
}
