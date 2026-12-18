'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { withIdLetters } from '@/lib/config'
import { SECTION_LETTERS, generateIdPattern, parsePastedList, parseSkipList } from '@/lib/roster'
import type { StudentRecord } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ErpButton, ErpInput, ErpSelect, FieldLabel } from './erp-ui'

type Tab = 'range' | 'paste' | 'single' | 'old'

interface Props {
  defaultPrefix: string
  idLetters?: string
  hasStudents: boolean
  initialTab?: Tab
  onApply: (students: StudentRecord[], replace: boolean) => void
}

export function RosterBuilder({ defaultPrefix, idLetters, hasStudents, initialTab = 'range', onApply }: Props) {
  const initialPrefix = idLetters ? withIdLetters(defaultPrefix, idLetters) : defaultPrefix
  const [tab, setTab] = useState<Tab>(initialTab)
  const [startId, setStartId] = useState(`${initialPrefix}001`)
  const [endId, setEndId] = useState(`${initialPrefix}060`)
  const [skip, setSkip] = useState('')
  const [paste, setPaste] = useState('')
  const [singleId, setSingleId] = useState(idLetters ? `${idLetters} ` : '')
  const [singleName, setSingleName] = useState('')
  const [oldBatch, setOldBatch] = useState('')
  const [oldList, setOldList] = useState('')

  const [patternIds, setPatternIds] = useState<string[]>([])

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
  const [showSections, setShowSections] = useState(false)
  const [sections, setSections] = useState(4)
  const [section, setSection] = useState('')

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

  const tabs: { key: Tab; label: string }[] = [
    { key: 'range', label: 'Generate IDs' },
    { key: 'paste', label: 'Paste List' },
    { key: 'single', label: 'Add One' },
    { key: 'old', label: 'Old Batch Student' },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Student list source" className="grid grid-cols-2 sm:flex gap-1 border-b border-border">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              'px-2 sm:px-4 py-2.5 sm:py-2 text-sm font-medium -mb-px border-b-2 transition-colors',
              tab === t.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'range' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="r-start" required>
                Start ID
              </FieldLabel>
              <ErpInput id="r-start" value={startId} onChange={(e) => setStartId(e.target.value)} placeholder={`${ph} 2304001`} />
            </div>
            <div>
              <FieldLabel htmlFor="r-end" required>
                End ID
              </FieldLabel>
              <ErpInput id="r-end" value={endId} onChange={(e) => setEndId(e.target.value)} placeholder={`${ph} 2304060`} />
            </div>
            {patternIds.map((value, i) => (
              <div key={i}>
                <FieldLabel htmlFor={`r-pattern-${i}`}>{i === 0 ? '2nd ID (pattern)' : '3rd ID (pattern check)'}</FieldLabel>
                <div className="flex gap-2">
                  <ErpInput
                    id={`r-pattern-${i}`}
                    value={value}
                    onChange={(e) => setPatternIds((ids) => ids.map((v, j) => (j === i ? e.target.value : v)))}
                    placeholder={`${ph} ${i === 0 ? "2304005" : "2304009"}`}
                  />
                  <button
                    type="button"
                    aria-label="Remove pattern ID"
                    onClick={() => setPatternIds((ids) => ids.slice(0, i))}
                    className="shrink-0 rounded-sm border border-input px-2 text-muted-foreground hover:text-destructive"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </div>
              </div>
            ))}
            {showSections && (
              <>
                <div>
                  <FieldLabel htmlFor="r-nsec">Number of Sections</FieldLabel>
                  <div className="flex gap-2">
                    <ErpSelect
                      id="r-nsec"
                      value={sections}
                      onChange={(e) => {
                        const n = Number(e.target.value)
                        setSections(n)
                        if (section && SECTION_LETTERS.indexOf(section) >= n) setSection('')
                      }}
                    >
                      {[2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {`${n} sections (${SECTION_LETTERS.slice(0, n).join(', ')})`}
                        </option>
                      ))}
                    </ErpSelect>
                    <button
                      type="button"
                      aria-label="Remove sections"
                      onClick={() => {
                        setShowSections(false)
                        setSection('')
                      }}
                      className="shrink-0 rounded-sm border border-input px-2 text-muted-foreground hover:text-destructive"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                </div>
                <div>
                  <FieldLabel htmlFor="r-sec">Section</FieldLabel>
                  <ErpSelect id="r-sec" value={section} onChange={(e) => setSection(e.target.value)}>
                    <option value="">All sections</option>
                    {SECTION_LETTERS.slice(0, sections).map((l) => (
                      <option key={l} value={l}>
                        {`Section ${l}`}
                      </option>
                    ))}
                  </ErpSelect>
                </div>
              </>
            )}
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="r-ex">Skip IDs</FieldLabel>
              <ErpInput id="r-ex" value={skip} onChange={(e) => setSkip(e.target.value)} placeholder={`${ph} 2304005, 2304030-2304032`} />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {patternIds.length < 2 && (
              <ErpButton
                variant="outline"
                onClick={() => setPatternIds((ids) => [...ids, ''])}
                className="h-9 px-3 text-sm"
              >
                <Plus className="size-4" aria-hidden />
                {patternIds.length === 0 ? 'Add 2nd ID (pattern)' : 'Add 3rd ID'}
              </ErpButton>
            )}
            {!showSections && (
              <ErpButton variant="outline" onClick={() => setShowSections(true)} className="h-9 px-3 text-sm">
                <Plus className="size-4" aria-hidden />
                Add Sections
              </ErpButton>
            )}
          </div>

          <div className="text-sm text-muted-foreground leading-relaxed">
            {result.error ? (
              <p className="text-destructive">{result.error}</p>
            ) : preview.length > 0 ? (
              <p>
                {'Will create '}
                <strong className="text-foreground">{preview.length}</strong>
                {' students'}
                {result.step > 1 && ` (every ${result.step}th ID)`}
                {': '}
                <span className="font-mono text-foreground">
                  {preview
                    .slice(0, 4)
                    .map((s) => (s.section ? `${s.id} (${s.section})` : s.id))
                    .join(', ')}
                  {preview.length > 4 && ` … ${preview[preview.length - 1].id}`}
                </span>
              </p>
            ) : (
              <p>No IDs match. Check the range, pattern, section, or skip list.</p>
            )}
            {result.warning && <p className="mt-1 text-destructive">{result.warning}</p>}
            {showSections && (
              <p className="mt-1">
                {`Sections rotate by roll number: 001 → A, 002 → B, 003 → C`}
                {sections >= 4 ? ', 004 → D' : ''}
                {`, then back to A.`}
              </p>
            )}
          </div>
          <ApplyButtons disabled={preview.length === 0} hasStudents={hasStudents} onApply={(replace) => onApply(preview, replace)} />
        </div>
      )}

      {tab === 'paste' && (
        <div className="flex flex-col gap-3">
          <FieldLabel htmlFor="r-paste">One student per line — ID, Name (name optional)</FieldLabel>
          <textarea
            id="r-paste"
            rows={6}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={'CS 2304020, Student Name\nCS 2304055, Another Student'}
            className="w-full rounded-sm border border-input bg-card p-3 text-sm font-mono leading-relaxed focus-visible:outline-2 focus-visible:outline-primary"
          />
          <p className="text-sm text-muted-foreground">{pasted.length} students detected.</p>
          <ApplyButtons disabled={pasted.length === 0} hasStudents={hasStudents} onApply={(replace) => onApply(pasted, replace)} />
        </div>
      )}

      {tab === 'single' && (
        <form
          className="grid grid-cols-1 sm:grid-cols-[1fr_1.5fr_auto] gap-4 items-end"
          onSubmit={(e) => {
            e.preventDefault()
            if (!singleId.trim()) return
            onApply([{ id: singleId.trim(), name: singleName.trim(), status: 'P', comment: '' }], false)
            setSingleId('')
            setSingleName('')
          }}
        >
          <div>
            <FieldLabel htmlFor="r-sid" required>
              Student ID
            </FieldLabel>
            <ErpInput id="r-sid" value={singleId} onChange={(e) => setSingleId(e.target.value)} placeholder={`${ph} 2304020`} />
          </div>
          <div>
            <FieldLabel htmlFor="r-sname">Student Name</FieldLabel>
            <ErpInput id="r-sname" value={singleName} onChange={(e) => setSingleName(e.target.value)} placeholder="Student Name" />
          </div>
          <ErpButton type="submit" disabled={!singleId.trim()}>
            Add Student
          </ErpButton>
        </form>
      )}

      {tab === 'old' && (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (oldStudents.length === 0) return
            onApply(oldStudents, false)
            setOldList('')
          }}
        >
          <p className="text-sm text-muted-foreground leading-relaxed">
            Add students from a previous batch (retake or irregular). They are added to the end of this list and marked as
            Old Batch on the sheet and in every export.
          </p>
          <div className="sm:max-w-xs">
            <FieldLabel htmlFor="r-obatch">Batch (optional)</FieldLabel>
            <ErpInput id="r-obatch" value={oldBatch} onChange={(e) => setOldBatch(e.target.value)} placeholder="2022" />
          </div>
          <div>
            <FieldLabel htmlFor="r-olist" required>
              Old batch student IDs — one per line, ID, Name (name optional)
            </FieldLabel>
            <textarea
              id="r-olist"
              rows={4}
              value={oldList}
              onChange={(e) => setOldList(e.target.value)}
              placeholder={'CS 2204015, Rahim Uddin\nCS 2204031'}
              className="w-full rounded-sm border border-input bg-card p-3 text-sm font-mono leading-relaxed focus-visible:outline-2 focus-visible:outline-primary"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ErpButton type="submit" disabled={oldStudents.length === 0}>
              Add Old Batch Student{oldStudents.length > 1 ? 's' : ''}
            </ErpButton>
            <span className="text-sm text-muted-foreground">{oldStudents.length} detected</span>
          </div>
        </form>
      )}
    </div>
  )
}

function ApplyButtons({
  disabled,
  hasStudents,
  onApply,
}: {
  disabled: boolean
  hasStudents: boolean
  onApply: (replace: boolean) => void
}) {
  return (
    <div className="flex flex-wrap gap-3">
      <ErpButton disabled={disabled} onClick={() => onApply(!hasStudents)}>
        {hasStudents ? 'Add to List' : 'Load Student'}
      </ErpButton>
      {hasStudents && (
        <ErpButton variant="outline" disabled={disabled} onClick={() => onApply(true)}>
          Replace List
        </ErpButton>
      )}
    </div>
  )
}
