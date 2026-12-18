import { useLocalSearchParams } from 'expo-router'
import { SheetEditor } from '../../components/SheetEditor'
import { Muted, Panel, Screen } from '../../components/ui'
import { useAppState } from '../../lib/store'

export default function EditSheet() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { sheets, mode } = useAppState()
  const sheet = sheets.find((s) => s.id === id)

  if (!sheet) {
    return (
      <Screen>
        <Panel>
          <Muted>This attendance sheet was not found on this device.</Muted>
        </Panel>
      </Screen>
    )
  }
  return <SheetEditor key={sheet.id} initial={sheet} mode={mode ?? sheet.mode} />
}
