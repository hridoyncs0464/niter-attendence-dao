import { router } from 'expo-router'
import { useState } from 'react'
import { Alert, Platform, Text } from 'react-native'
import { Button, Field, Input, Muted, Notice, Panel, Screen, SectionTitle, styles } from '../components/ui'
import { OPTION_LABELS } from '../lib/config'
import { actions, useAppState } from '../lib/store'
import type { OptionLists } from '../lib/types'
import { colors } from '../theme'

const KEYS = Object.keys(OPTION_LABELS) as (keyof OptionLists)[]
const EDITABLE_OPTION_KEYS: (keyof OptionLists)[] = ['departments', 'programs', 'timeSlots']

export default function SettingsScreen() {
  const state = useAppState()
  const [name, setName] = useState(state.profile.name)
  const [idPrefix, setIdPrefix] = useState(state.profile.idPrefix)
  const [lists, setLists] = useState(() =>
    Object.fromEntries(KEYS.map((k) => [k, state.options[k].join('\n')])) as Record<keyof OptionLists, string>,
  )
  const [saved, setSaved] = useState(false)

  function save() {
    actions.setProfile({ name: name.trim(), idPrefix })
    actions.setOptions(
      Object.fromEntries(
        KEYS.map((k) => [k, [...new Set(lists[k].split('\n').map((v) => v.trim()).filter(Boolean))]]),
      ) as unknown as OptionLists,
    )
    setSaved(true)
  }

  function resetAll() {
    const run = () => {
      actions.resetAll()
      router.replace('/')
    }
    const msg = 'This deletes every saved attendance sheet and setting on this device.'
    if (Platform.OS === 'web') {
      if (window.confirm(msg)) run()
    } else {
      Alert.alert('Reset all data', msg, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: run },
      ])
    }
  }

  return (
    <Screen>
      <Panel>
        <SectionTitle icon="swap-horizontal-outline">Mode</SectionTitle>
        <Muted>{`Current: ${state.mode === 'teacher' ? 'Teacher Mode' : state.mode === 'student' ? 'Student Mode' : 'Not selected'}`}</Muted>
        <Button
          variant="outline"
          title={state.mode === 'teacher' ? 'Switch to Student Mode' : 'Switch to Teacher Mode'}
          onPress={() => actions.setMode(state.mode === 'teacher' ? 'student' : 'teacher')}
        />
      </Panel>

      <Panel>
        <SectionTitle icon="person-outline">Profile</SectionTitle>
        <Field label="Your name (Taken By)">
          <Input value={name} onChangeText={setName} placeholder="Your name" accessibilityLabel="Your name" />
        </Field>
        <Field label="Default ID prefix">
          <Input value={idPrefix} onChangeText={setIdPrefix} placeholder="CS 2304" autoCapitalize="characters" accessibilityLabel="Default ID prefix" />
        </Field>
      </Panel>

      <Panel>
        <SectionTitle icon="list-outline">Editable dropdown lists</SectionTitle>
        <Muted>One option per line.</Muted>
        <Muted>Held In, Courses, and Class Types stay available in attendance forms but cannot be edited here. AC block and room number are entered on each sheet.</Muted>
        {EDITABLE_OPTION_KEYS.map((k) => (
          <Field key={k} label={OPTION_LABELS[k]}>
            <Input multiline value={lists[k]} onChangeText={(v) => setLists((l) => ({ ...l, [k]: v }))} accessibilityLabel={OPTION_LABELS[k]} />
          </Field>
        ))}
      </Panel>

      {saved && <Notice>Settings saved.</Notice>}
      <Button title="Save Settings" onPress={save} />

      <Panel>
        <SectionTitle icon="warning-outline">Danger zone</SectionTitle>
        <Text style={{ color: colors.muted, fontSize: 14 }}>{`${state.sheets.length} sheets stored on this device.`}</Text>
        <Button variant="danger" title="Reset All Data" onPress={resetAll} style={styles.row} />
      </Panel>
    </Screen>
  )
}
