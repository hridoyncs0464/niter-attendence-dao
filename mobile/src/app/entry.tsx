import { Redirect } from 'expo-router'
import { SheetEditor } from '../components/SheetEditor'
import { useAppState } from '../lib/store'

export default function EntryScreen() {
  const { mode } = useAppState()
  if (!mode) return <Redirect href="/" />
  return <SheetEditor mode={mode} />
}
