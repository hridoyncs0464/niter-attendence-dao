'use client'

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

let current: AppState | null = null
const listeners = new Set<() => void>()

function read(): AppState {
  if (current) return current
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<AppState>) : {}
    current = {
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
  } catch {
    current = DEFAULT_STATE
  }
  return current
}

function write(next: AppState) {
  current = next
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      current = null
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_STATE)
}

const noopSubscribe = () => () => {}
export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
}

export const actions = {
  setMode(mode: Mode) {
    write({ ...read(), mode })
  },
  upsertSheet(sheet: AttendanceSheet) {
    const state = read()
    const exists = state.sheets.some((s) => s.id === sheet.id)
    const sheets = exists
      ? state.sheets.map((s) => (s.id === sheet.id ? sheet : s))
      : [sheet, ...state.sheets]
    write({ ...state, sheets })
  },
  deleteSheet(id: string) {
    const state = read()
    write({ ...state, sheets: state.sheets.filter((s) => s.id !== id) })
  },
  setOptions(options: OptionLists) {
    write({ ...read(), options })
  },
  addOption(key: keyof OptionLists, value: string) {
    const state = read()
    const trimmed = value.trim()
    if (!trimmed || state.options[key].includes(trimmed)) return
    write({ ...state, options: { ...state.options, [key]: [...state.options[key], trimmed] } })
  },
  setProfile(profile: Profile) {
    write({ ...read(), profile })
  },
  resetAll() {
    write({ ...DEFAULT_STATE })
  },
}

export function newId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}
