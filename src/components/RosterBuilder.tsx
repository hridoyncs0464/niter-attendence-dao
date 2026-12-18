import { useState } from 'react'
import { Text, View } from 'react-native'
import { withIdLetters } from '../lib/config'
import { SECTION_LETTERS, generateIdPattern, parsePastedList, parseSkipList } from '../lib/roster'
import type { StudentRecord } from '../lib/types'
import { colors } from '../theme'
import { Button, Field, Input, Muted, Select, Tabs, styles } from './ui'

type Tab = 'range' | 'paste' | 'single' | 'old'

interface Props {
  defaultPrefix: string
  idLetters?: string
  hasStudents: boolean
  initialTab?: Tab
  onApply: (students: StudentRecord[], replace: boolean) => void
}

const TABS: { key: Tab; label: string }[] = [
  { key: 'range', label: 'Generate IDs' },
  { key: 'paste', label: 'Paste List' },
  { key: 'single', label: 'Add One' },
  { key: 'old', label: 'Old Batch Student' },
]

export function RosterBuilder({ defaultPrefix, idLetters, hasStudents, initialTab = 'range', onApply }: Props) {
  const initialPrefix = idLetters ? withIdLetters(defaultPrefix, idLetters) : defaultPrefix
  const [tab, setTab] = useState<Tab>(initialTab)
  const [startId, setStartId] = useState(`${initialPrefix}001`)
  const [endId, setEndId] = useState(`${initialPrefix}060`)
  const [patternIds, setPatternIds] = useState<string[]>([])
  const [showSections, setShowSections] = useState(false)
  const [sections, setSections] = useState(4)
  const [section, setSection] = useState('')
  const [skip, setSkip] = useState('')
  const [paste, setPaste] = useState('')
  const [singleId, setSingleId] = useState(idLetters ? `${idLetters} ` : '')
  const [singleName, setSingleName] = useState('')
  const [oldBatch, setOldBatch] = useState('')
  const [oldList, setOldList] = useState('')

  const [appliedLetters, setAppliedLetters] = useState(idLetters)
  if (idLetters && idLetters !== appliedLetters) {
    setAppliedLetters(idLetters)
    const swap = (v: string) => (v.trim() ? withIdLetters(v, idLetters) : v)
    setStartId(swap)
    setEndId(swap)
    setSingleId((v) => (v.trim() ? withIdLetters(v, idLetters) : `${idLetters} `))
    setPatternIds((ids) => ids.map(swap))
  }
  const ph = idLetters ?? 'CS'

  const result = generateIdPattern({
    startId,
    endId,
    secondId: patternIds[0],
    thirdId: patternIds[1],
    sections: showSections ? sections : 1,
    section: showSections ? section : '',
    skip: parseSkipList(skip),
  })
  const preview = result.students
  const pasted = parsePastedList(paste)
  const oldStudents = parsePastedList(oldList).map((s) => ({ ...s, oldBatch: true, batch: oldBatch.trim() || undefined }))

  const idInputProps = { autoCapitalize: 'characters' as const, autoCorrect: false }

  return (
    <View style={{ gap: 14 }}>
      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      {tab === 'range' && (
        <View style={{ gap: 14 }}>
          <Field label="Start ID" required>
            <Input value={startId} onChangeText={setStartId} placeholder={`${ph} 2304001`} accessibilityLabel="Start ID" {...idInputProps} />
          </Field>
          <Field label="End ID" required>
            <Input value={endId} onChangeText={setEndId} placeholder={`${ph} 2304060`} accessibilityLabel="End ID" {...idInputProps} />
          </Field>

          {patternIds.map((value, i) => (
            <Field key={i} label={i === 0 ? '2nd ID (pattern)' : '3rd ID (pattern check)'}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Input
                  style={{ flex: 1 }}
                  value={value}
                  onChangeText={(t) => setPatternIds((ids) => ids.map((v, j) => (j === i ? t : v)))}
                  placeholder={`${ph} ${i === 0 ? '2304005' : '2304009'}`}
                  accessibilityLabel={i === 0 ? '2nd ID' : '3rd ID'}
                  {...idInputProps}
                />
                <Button variant="outline" icon="close" title="" onPress={() => setPatternIds((ids) => ids.slice(0, i))} />
              </View>
            </Field>
          ))}

          {showSections && (
            <>
              <Field label="Number of Sections">
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Select
                      title="Number of Sections"
                      value={String(sections)}
                      options={[2, 3, 4, 5, 6].map((n) => ({
                        value: String(n),
                        label: `${n} sections (${SECTION_LETTERS.slice(0, n).join(', ')})`,
                      }))}
                      onChange={(v) => {
                        const n = Number(v)
                        setSections(n)
                        if (section && SECTION_LETTERS.indexOf(section) >= n) setSection('')
                      }}
                    />
                  </View>
                  <Button
                    variant="outline"
                    icon="close"
                    title=""
                    onPress={() => {
                      setShowSections(false)
                      setSection('')
                    }}
                  />
                </View>
              </Field>
              <Field label="Section">
                <Select
                  title="Section"
                  value={section}
                  options={[{ value: '', label: 'All sections' }, ...SECTION_LETTERS.slice(0, sections).map((l) => ({ value: l, label: `Section ${l}` }))]}
                  onChange={setSection}
                />
              </Field>
            </>
          )}

          <Field label="Skip IDs">
            <Input value={skip} onChangeText={setSkip} placeholder={`${ph} 2304005, 2304030-2304032`} accessibilityLabel="Skip IDs" {...idInputProps} />
          </Field>

          <View style={styles.row}>
            {patternIds.length < 2 && (
              <Button
                compact
                variant="outline"
                icon="add"
                title={patternIds.length === 0 ? 'Add 2nd ID (pattern)' : 'Add 3rd ID'}
                onPress={() => setPatternIds((ids) => [...ids, ''])}
              />
            )}
            {!showSections && <Button compact variant="outline" icon="add" title="Add Sections" onPress={() => setShowSections(true)} />}
          </View>

          <View style={{ gap: 4 }}>
            {result.error ? (
              <Text style={{ color: colors.destructive, fontSize: 14, lineHeight: 21 }}>{result.error}</Text>
            ) : preview.length > 0 ? (
              <Muted>
                {'Will create '}
                <Text style={{ fontWeight: '700', color: colors.foreground }}>{preview.length}</Text>
                {' students'}
                {result.step > 1 ? ` (every ${result.step}th ID)` : ''}
                {': '}
                <Text style={{ fontFamily: 'monospace', color: colors.foreground }}>
                  {preview.slice(0, 3).map((s) => (s.section ? `${s.id} (${s.section})` : s.id)).join(', ')}
                  {preview.length > 3 ? ` … ${preview[preview.length - 1].id}` : ''}
                </Text>
              </Muted>
            ) : (
              <Muted>No IDs match. Check the range, pattern, section, or skip list.</Muted>
            )}
            {result.warning && <Text style={{ color: colors.destructive, fontSize: 14 }}>{result.warning}</Text>}
            {showSections && (
              <Muted>{`Sections rotate by roll number: 001 → A, 002 → B, 003 → C${sections >= 4 ? ', 004 → D' : ''}, then back to A.`}</Muted>
            )}
          </View>
          <ApplyButtons disabled={preview.length === 0} hasStudents={hasStudents} onApply={(r) => onApply(preview, r)} />
        </View>
      )}

      {tab === 'paste' && (
        <View style={{ gap: 12 }}>
          <Field label="One student per line — ID, Name (name optional)">
            <Input
              multiline
              value={paste}
              onChangeText={setPaste}
              placeholder={'CS 2304020, Student Name\nCS 2304055, Another Student'}
              accessibilityLabel="Paste student list"
              autoCorrect={false}
            />
          </Field>
          <Muted>{`${pasted.length} students detected.`}</Muted>
          <ApplyButtons disabled={pasted.length === 0} hasStudents={hasStudents} onApply={(r) => onApply(pasted, r)} />
        </View>
      )}

      {tab === 'single' && (
        <View style={{ gap: 14 }}>
          <Field label="Student ID" required>
            <Input value={singleId} onChangeText={setSingleId} placeholder={`${ph} 2304020`} accessibilityLabel="Student ID" {...idInputProps} />
          </Field>
          <Field label="Student Name">
            <Input value={singleName} onChangeText={setSingleName} placeholder="Student Name" accessibilityLabel="Student Name" />
          </Field>
          <Button
            title="Add Student"
            disabled={!singleId.trim()}
            onPress={() => {
              onApply([{ id: singleId.trim(), name: singleName.trim(), status: 'P', comment: '' }], false)
              setSingleId(idLetters ? `${idLetters} ` : '')
              setSingleName('')
            }}
          />
        </View>
      )}

      {tab === 'old' && (
        <View style={{ gap: 14 }}>
          <Muted>
            Add students from a previous batch (retake or irregular). They are added to the end of this list and marked as Old
            Batch on the sheet and in every export.
          </Muted>
          <Field label="Batch (optional)">
            <Input value={oldBatch} onChangeText={setOldBatch} placeholder="2022" keyboardType="number-pad" accessibilityLabel="Batch" />
          </Field>
          <Field label="Old batch student IDs — one per line, ID, Name (name optional)" required>
            <Input
              multiline
              value={oldList}
              onChangeText={setOldList}
              placeholder={'CS 2204015, Rahim Uddin\nCS 2204031'}
              accessibilityLabel="Old batch student IDs"
              autoCorrect={false}
            />
          </Field>
          <Muted>{`${oldStudents.length} detected`}</Muted>
          <Button
            title={`Add Old Batch Student${oldStudents.length > 1 ? 's' : ''}`}
            disabled={oldStudents.length === 0}
            onPress={() => {
              onApply(oldStudents, false)
              setOldList('')
            }}
          />
        </View>
      )}
    </View>
  )
}

function ApplyButtons({ disabled, hasStudents, onApply }: { disabled: boolean; hasStudents: boolean; onApply: (replace: boolean) => void }) {
  return (
    <View style={styles.row}>
      <Button style={{ flexGrow: 1 }} disabled={disabled} title={hasStudents ? 'Add to List' : 'Load Student'} onPress={() => onApply(!hasStudents)} />
      {hasStudents && <Button style={{ flexGrow: 1 }} variant="outline" disabled={disabled} title="Replace List" onPress={() => onApply(true)} />}
    </View>
  )
}
