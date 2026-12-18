'use client'

import { useState } from 'react'
import { ErpButton, ErpInput, FieldLabel, PageTitle, Panel } from '@/components/niter/erp-ui'
import { ModeSelect } from '@/components/niter/mode-select'
import { OPTION_LABELS } from '@/lib/config'
import { actions, useAppState, useHydrated } from '@/lib/store'
import type { OptionLists } from '@/lib/types'

const EDITABLE_OPTION_KEYS: (keyof OptionLists)[] = ['departments', 'programs', 'timeSlots']

export default function SettingsPage() {
  const hydrated = useHydrated()
  if (!hydrated) return <PageTitle>Setup</PageTitle>
  return <Settings />
}

function Settings() {
  const { mode, profile, options } = useAppState()
  const [name, setName] = useState(profile.name)
  const [prefix, setPrefix] = useState(profile.idPrefix)
  const [lists, setLists] = useState<Record<keyof OptionLists, string>>(
    () =>
      Object.fromEntries(Object.entries(options).map(([k, v]) => [k, (v as string[]).join('\n')])) as Record<
        keyof OptionLists,
        string
      >,
  )
  const [saved, setSaved] = useState('')

  function saveAll() {
    actions.setProfile({ name: name.trim(), idPrefix: prefix.trim() })
    const next = Object.fromEntries(
      Object.entries(lists).map(([k, v]) => [k, v.split('\n').map((l) => l.trim()).filter(Boolean)]),
    ) as unknown as OptionLists
    actions.setOptions(next)
    setSaved('Setup saved on this device.')
  }

  return (
    <>
      <PageTitle>Setup</PageTitle>
      <div className="flex flex-col gap-5">
        <Panel>
          <h2 className="text-base font-semibold mb-3">Mode</h2>
          <ModeSelect current={mode} />
        </Panel>

        <Panel className="flex flex-col gap-4">
          <h2 className="text-base font-semibold">Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="p-name">Your Name</FieldLabel>
              <ErpInput id="p-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="p-prefix">Default Student ID Prefix</FieldLabel>
              <ErpInput id="p-prefix" value={prefix} onChange={(e) => setPrefix(e.target.value)} placeholder="CS 2304" />
            </div>
          </div>
        </Panel>

        <Panel className="flex flex-col gap-4">
          <div>
            <h2 className="text-base font-semibold">Editable Dropdown Options</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">One option per line. These fill the ERP-style dropdowns.</p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Held In, Courses, and Class Types stay available in attendance forms but cannot be edited here. AC block and room number are entered on each sheet.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {EDITABLE_OPTION_KEYS.map((key) => (
              <div key={key}>
                <FieldLabel htmlFor={`opt-${key}`}>{OPTION_LABELS[key]}</FieldLabel>
                <textarea
                  id={`opt-${key}`}
                  rows={4}
                  value={lists[key]}
                  onChange={(e) => setLists((l) => ({ ...l, [key]: e.target.value }))}
                  className="w-full rounded-sm border border-input bg-card p-2 text-sm leading-relaxed focus-visible:outline-2 focus-visible:outline-primary"
                />
              </div>
            ))}
          </div>
        </Panel>

        <div className="flex flex-wrap items-center gap-3">
          <ErpButton onClick={saveAll}>Save Setup</ErpButton>
          <ErpButton
            variant="danger"
            onClick={() => {
              if (window.confirm('Erase all attendance, options and profile from this device?')) {
                actions.resetAll()
                window.location.href = '/'
              }
            }}
          >
            Erase All Data
          </ErpButton>
          {saved && (
            <p role="status" className="text-sm text-primary">
              {saved}
            </p>
          )}
        </div>
      </div>
    </>
  )
}
