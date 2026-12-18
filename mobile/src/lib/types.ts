export type Mode = 'student' | 'teacher'
export type AttendanceStatus = 'P' | 'A'
export type SheetStatus = 'draft' | 'final'

export interface StudentRecord {
  id: string
  name: string
  status: AttendanceStatus
  comment: string
  oldBatch?: boolean
  batch?: string
  section?: string
}

export interface SheetMeta {
  department: string
  program: string
  heldIn: string
  course: string
  classType: string
  timeSlot: string
  scheduleDate: string
  heldOnDate: string
  room: string
  teacherName: string
  takenBy: string
}

export interface AttendanceSheet {
  id: string
  createdAt: string
  updatedAt: string
  mode: Mode
  status: SheetStatus
  source: 'created' | 'imported'
  meta: SheetMeta
  students: StudentRecord[]
}

export interface OptionLists {
  departments: string[]
  programs: string[]
  heldIn: string[]
  courses: string[]
  classTypes: string[]
  timeSlots: string[]
  rooms: string[]
}

export interface Profile {
  name: string
  idPrefix: string
}

export interface AppState {
  mode: Mode | null
  sheets: AttendanceSheet[]
  options: OptionLists
  profile: Profile
}

export const EMPTY_META: SheetMeta = {
  department: '',
  program: '',
  heldIn: '',
  course: '',
  classType: '',
  timeSlot: '',
  scheduleDate: '',
  heldOnDate: '',
  room: '',
  teacherName: '',
  takenBy: '',
}
