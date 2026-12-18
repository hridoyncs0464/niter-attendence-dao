'use client'

import { useState } from 'react'
import { Copy, FileDown, FileJson, FileSpreadsheet, FileText, Mail, MessageCircle, Share2 } from 'lucide-react'
import { exportSheet, shareMessage, shareSheet, shareTo, type ExportFormat, type ShareTarget } from '@/lib/export'
import type { AttendanceSheet } from '@/lib/types'
import { ErpButton, ErpSelect } from './erp-ui'

const FORMATS: { format: ExportFormat; label: string; icon: typeof FileText }[] = [
  { format: 'pdf', label: 'PDF', icon: FileText },
  { format: 'xlsx', label: 'Excel Sheet', icon: FileSpreadsheet },
  { format: 'csv', label: 'CSV', icon: FileDown },
  { format: 'json', label: 'JSON', icon: FileJson },
]

export function ExportBar({ sheet, disabled }: { sheet: AttendanceSheet; disabled?: boolean }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [shareFormat, setShareFormat] = useState<ExportFormat>('pdf')
  const [message, setMessage] = useState('')

  async function run(key: string, fn: () => Promise<unknown>) {
    setBusy(key)
    setMessage('')
    try {
      const result = await fn()
      if (result === 'downloaded') setMessage('Sharing is not supported in this browser — the file was downloaded instead.')
      if (result === 'opened')
        setMessage('The file was downloaded. Attach it in the window that opened — the attendance summary is already filled in.')
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') setMessage(`Export failed: ${(err as Error).message}`)
    } finally {
      setBusy(null)
    }
  }

  const share = (target: ShareTarget) => run(target, () => shareTo(sheet, shareFormat, target))
  const locked = disabled || busy !== null

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="dl-heading" className="flex flex-col gap-2">
        <h3 id="dl-heading" className="text-sm font-semibold">
          Download as
        </h3>
        <div className="flex flex-wrap gap-2">
          {FORMATS.map(({ format, label, icon: Icon }) => (
            <ErpButton
              key={format}
              variant="outline"
              className="h-9 px-3 text-sm"
              disabled={locked}
              onClick={() => run(format, () => exportSheet(sheet, format))}
            >
              <Icon className="size-4" aria-hidden="true" />
              {busy === format ? 'Preparing…' : label}
            </ErpButton>
          ))}
        </div>
      </section>

      <section aria-labelledby="share-heading" className="flex flex-col gap-3 rounded-sm border border-border bg-accent p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="share-heading" className="text-sm font-semibold">
            Share the file
          </h3>
          <span className="flex items-center gap-2">
            <label htmlFor="share-format" className="text-sm text-muted-foreground">
              File type
            </label>
            <ErpSelect
              id="share-format"
              value={shareFormat}
              onChange={(e) => setShareFormat(e.target.value as ExportFormat)}
              className="h-9 w-32 text-sm"
            >
              {FORMATS.map((f) => (
                <option key={f.format} value={f.format}>
                  {f.label}
                </option>
              ))}
            </ErpSelect>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <ErpButton className="h-10 px-4 text-sm bg-whatsapp text-whatsapp-foreground hover:bg-whatsapp/90 border-whatsapp" disabled={locked} onClick={() => share('whatsapp')}>
            <MessageCircle className="size-4" aria-hidden="true" />
            {busy === 'whatsapp' ? 'Preparing…' : 'WhatsApp'}
          </ErpButton>
          <ErpButton variant="danger" className="h-10 px-4 text-sm" disabled={locked} onClick={() => share('gmail')}>
            <Mail className="size-4" aria-hidden="true" />
            {busy === 'gmail' ? 'Preparing…' : 'Gmail'}
          </ErpButton>
          <ErpButton variant="outline" className="h-10 px-4 text-sm" disabled={locked} onClick={() => share('email')}>
            <Mail className="size-4" aria-hidden="true" />
            {busy === 'email' ? 'Preparing…' : 'Email App'}
          </ErpButton>
          <ErpButton variant="primary" className="h-10 px-4 text-sm" disabled={locked} onClick={() => run('share', () => shareSheet(sheet, shareFormat))}>
            <Share2 className="size-4" aria-hidden="true" />
            {busy === 'share' ? 'Preparing…' : 'More Apps'}
          </ErpButton>
          <ErpButton
            variant="outline"
            className="h-10 px-4 text-sm"
            disabled={locked}
            onClick={() =>
              run('copy', async () => {
                await navigator.clipboard.writeText(shareMessage(sheet))
                setMessage('Attendance summary copied.')
              })
            }
          >
            <Copy className="size-4" aria-hidden="true" />
            Copy Summary
          </ErpButton>
        </div>
        {message && (
          <p role="status" className="text-sm text-muted-foreground leading-relaxed">
            {message}
          </p>
        )}
      </section>
    </div>
  )
}
