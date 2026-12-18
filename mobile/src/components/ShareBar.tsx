import { useState } from 'react'
import { Platform, View } from 'react-native'
import { FORMAT_LABELS, openGmail, openWhatsApp, shareFile, summaryText, type ExportFormat } from '../lib/export'
import type { AttendanceSheet } from '../lib/types'
import { Button, Field, Muted, Notice, Select, styles } from './ui'

const FORMATS = (Object.keys(FORMAT_LABELS) as ExportFormat[]).map((f) => ({ value: f, label: FORMAT_LABELS[f] }))

export function ShareBar({ sheet }: { sheet: AttendanceSheet }) {
  const [format, setFormat] = useState<ExportFormat>('pdf')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function run(title: string) {
    setBusy(true)
    setMessage('')
    try {
      const result = await shareFile(sheet, format, title)
      if (result === 'downloaded') setMessage(`${FORMAT_LABELS[format]} file saved to your downloads.`)
      if (result === 'unavailable') setMessage('Sharing is not available on this device.')
    } catch (e) {
      setMessage(`Could not create the file: ${e instanceof Error ? e.message : 'unknown error'}`)
    } finally {
      setBusy(false)
    }
  }
    
  const subject = `Attendance – ${sheet.meta.course || 'Class'} – ${sheet.meta.heldOnDate}`

  return (
    <View style={{ gap: 12 }}>
      <Field label="File format">
        <Select title="File format" value={format} options={FORMATS} onChange={(v) => setFormat(v as ExportFormat)} />
      </Field>
      <Button
        icon={Platform.OS === 'web' ? 'download-outline' : 'share-social-outline'}
        title={Platform.OS === 'web' ? `Download ${FORMAT_LABELS[format]}` : `Share ${FORMAT_LABELS[format]} File`}
        disabled={busy}
        onPress={() => run('Share attendance file')}
      />
      <View style={styles.row}>
        <Button style={{ flexGrow: 1 }} variant="whatsapp" icon="logo-whatsapp" title="WhatsApp" onPress={() => openWhatsApp(summaryText(sheet))} />
        <Button style={{ flexGrow: 1 }} variant="outline" icon="mail-outline" title="Gmail" onPress={() => openGmail(subject, summaryText(sheet))} />
      </View>
      <Muted>
        {Platform.OS === 'web'
          ? 'WhatsApp and Gmail send the attendance summary. Download the file to attach it.'
          : 'The share button attaches the file — pick WhatsApp, Gmail, Drive or Bluetooth from the list. WhatsApp and Gmail buttons send a text summary.'}
      </Muted>
      {message ? <Notice>{message}</Notice> : null}
    </View>
  )
}



