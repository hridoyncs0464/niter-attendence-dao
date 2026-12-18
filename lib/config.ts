import type { Mode, OptionLists, SheetMeta } from './types'

export const DEFAULT_TIME_SLOTS = [
  '8:00 AM - 9:15 AM',
  '9:15 AM - 10:30 AM',
  '10:30 AM - 11:45 AM',
  '11:45 AM - 1:00 PM',
  '1:30 PM - 2:45 PM',
  '2:45 PM - 4:00 PM',
]

/**
 * Values marked "observed" were read directly from the NITER UCAM dashboard screenshots.
 * Everything else is a placeholder the user is expected to replace in Settings,
 * because the full official dropdown lists were not visible.
 */
export const DEFAULT_OPTIONS: OptionLists = {
  departments: [
    'Textile Engineering',
    'Electrical & Electronic Engineering',
    'Computer Science & Engineering', // observed
    'Fashion Design & Apparel Engineering',
    'Industrial & Production Engineering',
  ],
  programs: ['TE', 'EEE', 'CSE', 'FDAE', 'IPE'], // "CSE" observed
  heldIn: ['Level 2 Term 2'],
  courses: [
    'Application Development Lab : CSE-2216 : 1.50 (A2)', // observed
    'Application Development Lab : CSE-2216 : 1.50 (B1)', // observed
  ],
  classTypes: ['Regular', 'Makeup', 'Extra'], // "Regular" observed
  timeSlots: DEFAULT_TIME_SLOTS,
  rooms: ['CSE Lab 1', 'CSE Lab 2', 'Room 301'],
}

export const LEVEL_OPTIONS = ['1', '2', '3', '4']
export const TERM_OPTIONS = ['1', '2']
export const AC_BLOCK_OPTIONS = ['AC1', 'AC2']

const PREVIOUS_DEFAULT_TIME_SLOTS = new Set([
  '1:30PM - 4:00PM',
  '9:00AM - 10:00AM',
  '10:00AM - 11:00AM',
  '11:00AM - 12:00PM',
])

export function mergeTimeSlots(saved?: string[]) {
  if (!saved?.some((slot) => PREVIOUS_DEFAULT_TIME_SLOTS.has(slot))) return saved ?? DEFAULT_TIME_SLOTS
  return [...new Set([...DEFAULT_TIME_SLOTS, ...saved.filter((slot) => !PREVIOUS_DEFAULT_TIME_SLOTS.has(slot))])]
}

export function simplifyHeldInOptions(saved?: string[]) {
  const options = saved ?? DEFAULT_OPTIONS.heldIn
  const simplified = options
    .map((option) => {
      const match = option.match(/\bLevel\s*(\d+)\s*Term\s*(\d+)\b/i)
      return match ? `Level ${match[1]} Term ${match[2]}` : ''
    })
    .filter(Boolean)
  return [...new Set(simplified.length ? simplified : DEFAULT_OPTIONS.heldIn)]
}

export function parseHeldInSelection(value: string) {
  const levelMatch = /\bLevel\s*(\d+)\b/i.exec(value)
  const termMatch = /\bTerm\s*(\d+)\b/i.exec(value)
  const level = levelMatch ? String(Number(levelMatch[1])) : ''
  const term = termMatch ? String(Number(termMatch[1])) : ''
  return {
    level: LEVEL_OPTIONS.includes(level) ? level : '',
    term: TERM_OPTIONS.includes(term) ? term : '',
  }
}

export function formatHeldInSelection(level: string, term: string) {
  return [level && `Level ${level}`, term && `Term ${term}`].filter(Boolean).join(' ')
}

export function isCompleteHeldInSelection(value: string) {
  const { level, term } = parseHeldInSelection(value)
  return Boolean(level && term)
}

export function parseRoomLocation(value: string) {
  const match = /^(AC[12])(?:\s+-\s+Room\s+(.+))?$/i.exec(value.trim())
  if (match) return { acBlock: match[1].toUpperCase(), roomNumber: match[2] ?? '' }
  return { acBlock: '', roomNumber: value }
}

export function formatRoomLocation(acBlock: string, roomNumber: string) {
  const block = AC_BLOCK_OPTIONS.includes(acBlock) ? acBlock : ''
  const room = roomNumber.trim()
  if (block && room) return `${block} - Room ${room}`
  return block || room
}

export const DEPARTMENT_PROGRAM: Record<string, string> = {
  'Textile Engineering': 'TE',
  'Electrical & Electronic Engineering': 'EEE',
  'Computer Science & Engineering': 'CSE',
  'Fashion Design & Apparel Engineering': 'FDAE',
  'Industrial & Production Engineering': 'IPE',
}

export const DEPARTMENT_ID_PREFIX: Record<string, string> = {
  'Textile Engineering': 'TE',
  'Electrical & Electronic Engineering': 'EE',
  'Computer Science & Engineering': 'CS',
  'Fashion Design & Apparel Engineering': 'FD',
  'Industrial & Production Engineering': 'IP',
}

/** Swaps the letter part of an ID ("CS 2304001" → "TE 2304001"), keeping the number. */
export function withIdLetters(id: string, letters: string) {
  const digits = id.replace(/^[A-Za-z]+\s*/, '')
  return `${letters} ${digits}`
}

export type FieldKey = keyof SheetMeta

export interface FieldDef {
  key: FieldKey
  label: string
  kind: 'select' | 'levelTerm' | 'acRoom' | 'date' | 'text'
  options?: keyof OptionLists
  span?: 'wide'
}

export const TEACHER_FIELDS: FieldDef[] = [
  { key: 'department', label: 'Choose Department', kind: 'select', options: 'departments', span: 'wide' },
  { key: 'program', label: 'Choose Program', kind: 'select', options: 'programs' },
  { key: 'heldIn', label: 'Choose Level / Term to Load Courses', kind: 'levelTerm', span: 'wide' },
  { key: 'course', label: 'Choose Course', kind: 'select', options: 'courses', span: 'wide' },
  { key: 'classType', label: 'Class Type', kind: 'select', options: 'classTypes' },
  { key: 'timeSlot', label: 'Time Slot', kind: 'select', options: 'timeSlots' },
  { key: 'scheduleDate', label: 'Schedule Date', kind: 'date' },
  { key: 'heldOnDate', label: 'Held on Date', kind: 'date' },
  { key: 'room', label: 'Room Number (Optional)', kind: 'acRoom', span: 'wide' },
]

export const STUDENT_FIELDS: FieldDef[] = [
  { key: 'department', label: 'Choose Department', kind: 'select', options: 'departments', span: 'wide' },
  { key: 'program', label: 'Choose Program', kind: 'select', options: 'programs' },
  { key: 'course', label: 'Choose Course', kind: 'select', options: 'courses', span: 'wide' },
  { key: 'heldOnDate', label: 'Class Date', kind: 'date' },
  { key: 'timeSlot', label: 'Time Slot', kind: 'select', options: 'timeSlots' },
  { key: 'teacherName', label: 'Send To (Teacher)', kind: 'text' },
  { key: 'takenBy', label: 'Taken By', kind: 'text' },
]

export const REQUIRED: Record<Mode, FieldKey[]> = {
  teacher: ['department', 'program', 'heldIn', 'course', 'classType', 'timeSlot', 'heldOnDate'],
  student: ['department', 'program', 'course', 'heldOnDate'],
}

export const OPTION_LABELS: Record<keyof OptionLists, string> = {
  departments: 'Departments',
  programs: 'Programs',
  heldIn: 'Held In (Level / Term)',
  courses: 'Courses (Title : Code : Credit (Section))',
  classTypes: 'Class Types',
  timeSlots: 'Time Slots',
  rooms: 'Room Numbers',
}
