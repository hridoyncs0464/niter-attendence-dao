import AsyncStorage from '@react-native-async-storage/async-storage'
import { useSyncExternalStore } from 'react'
import { DEFAULT_OPTIONS, mergeTimeSlots, simplifyHeldInOptions } from './config'
import type { AppState, AttendanceSheet, Mode, OptionLists, Profile } from './types'

const STORAGE_KEY = 'niter-attendance-taker:v1'

const DEFAULT_STATE: AppState = {
  mode: null,
  sheets: [],
  options: DEFAULT_OPTIONS,
  profile: { name: '', idPrefix: 'CS 2304' },
}

const union = (base: string[], extra?: string[]) => [...new Set([...base, ...(extra ?? [])])]

let current: AppState = DEFAULT_STATE
let hydrated = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function merge(parsed: Partial<AppState>): AppState {
  return {
    ...DEFAULT_STATE,
    ...parsed,
    options: {
      ...DEFAULT_OPTIONS,
      ...parsed.options,
      departments: union(DEFAULT_OPTIONS.departments, parsed.options?.departments),
      programs: union(DEFAULT_OPTIONS.programs, parsed.options?.programs),
      heldIn: simplifyHeldInOptions(parsed.options?.heldIn),
      timeSlots: mergeTimeSlots(parsed.options?.timeSlots),
    },
    profile: { ...DEFAULT_STATE.profile, ...parsed.profile },
  }
}

const hydration = AsyncStorage.getItem(STORAGE_KEY)
  .then((raw) => {
    current = raw ? merge(JSON.parse(raw) as Partial<AppState>) : DEFAULT_STATE
  })
  .catch(() => {
    current = DEFAULT_STATE
  })
  .finally(() => {
    hydrated = true
    emit()
  })

function write(next: AppState) {
  current = next
  emit()
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {})
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, () => current, () => current)
}

export function useHydrated() {
  return useSyncExternalStore(subscribe, () => hydrated, () => hydrated)
}

export const ready = () => hydration

export const actions = {
  setMode(mode: Mode) {
    write({ ...current, mode })
  },
  upsertSheet(sheet: AttendanceSheet) {
    const exists = current.sheets.some((s) => s.id === sheet.id)
    const sheets = exists
      ? current.sheets.map((s) => (s.id === sheet.id ? sheet : s))
      : [sheet, ...current.sheets]
    write({ ...current, sheets })
  },
  deleteSheet(id: string) {
    write({ ...current, sheets: current.sheets.filter((s) => s.id !== id) })
  },
  setOptions(options: OptionLists) {
    write({ ...current, options })
  },
  addOption(key: keyof OptionLists, value: string) {
    const trimmed = value.trim()
    if (!trimmed || current.options[key].includes(trimmed)) return
    write({ ...current, options: { ...current.options, [key]: [...current.options[key], trimmed] } })
  },
  setProfile(profile: Profile) {
    write({ ...current, profile })
  },
  resetAll() {
    write({ ...DEFAULT_STATE })
  },
}

export function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
