import { useState } from 'react'
import { SheetList } from '../../components/SheetList'
import { Input, Panel, Screen } from '../../components/ui'
import { useAppState } from '../../lib/store'

export default function UpdateList() {
  const { sheets } = useAppState()
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const filtered = q
    ? sheets.filter((s) => [s.meta.course, s.meta.heldOnDate, s.meta.room, s.meta.timeSlot].some((v) => v.toLowerCase().includes(q)))
    : sheets

  return (
    <Screen>
      <Panel>
        <Input value={query} onChangeText={setQuery} placeholder="Search course, date or room" accessibilityLabel="Search sheets" />
        <SheetList sheets={filtered} />
      </Panel>
    </Screen>
  )
}
