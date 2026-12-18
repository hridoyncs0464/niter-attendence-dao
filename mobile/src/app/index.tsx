import Ionicons from '@expo/vector-icons/Ionicons'
import { router, type Href } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { SheetList } from '../components/SheetList'
import { Button, Muted, Panel, Screen, SectionTitle, type IconName } from '../components/ui'
import { actions, useAppState } from '../lib/store'
import type { Mode } from '../lib/types'
import { colors } from '../theme'

const MODES: { mode: Mode; title: string; description: string; icon: IconName }[] = [
  {
    mode: 'student',
    title: 'Student Mode',
    description: 'Create attendance sheets, generate student IDs, mark attendance, and share PDF or Excel files with teachers.',
    icon: 'school-outline',
  },
  {
    mode: 'teacher',
    title: 'Teacher Mode',
    description: 'Create and manage official-style attendance sheets, finalize them, remove students, and prepare ERP-compatible reports.',
    icon: 'clipboard-outline',
  },
]

const ACTIONS: { href: Href; label: string; desc: string; icon: IconName }[] = [
  { href: '/entry', label: 'Class Attendance Entry', desc: 'Start a new attendance sheet', icon: 'add-circle-outline' },
  { href: '/update', label: 'Class Attendance Update', desc: 'Edit, export or share saved sheets', icon: 'list-outline' },
  { href: '/report', label: 'Attendance Report', desc: 'Course-wise present percentage', icon: 'pie-chart-outline' },
]

function ModeSelect() {
  return (
    <Screen>
      <View style={{ gap: 6, paddingVertical: 8 }}>
        <Text style={s.title} accessibilityRole="header">
          Choose how you will use the app
        </Text>
        <Muted>You can switch modes any time from Settings.</Muted>
      </View>
      {MODES.map((m) => (
        <Pressable
          key={m.mode}
          accessibilityRole="button"
          onPress={() => actions.setMode(m.mode)}
          style={({ pressed }) => [s.card, pressed && { borderColor: colors.primary }]}
        >
          <View style={s.iconBox}>
            <Ionicons name={m.icon} size={24} color="#ffffff" />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={s.cardTitle}>{m.title}</Text>
            <Muted>{m.description}</Muted>
          </View>
        </Pressable>
      ))}
    </Screen>
  )
}

export default function Home() {
  const { mode, sheets } = useAppState()
  if (!mode) return <ModeSelect />

  return (
    <Screen>
      <Text style={s.title} accessibilityRole="header">
        {mode === 'teacher' ? 'Teacher Dashboard' : 'Student Dashboard'}
      </Text>
      {ACTIONS.map((a) => (
        <Pressable
          key={a.label}
          accessibilityRole="button"
          onPress={() => router.push(a.href)}
          style={({ pressed }) => [s.card, pressed && { borderColor: colors.primary }]}
        >
          <View style={s.iconBox}>
            <Ionicons name={a.icon} size={22} color="#ffffff" />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.cardTitle}>{a.label}</Text>
            <Muted>{a.desc}</Muted>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
      ))}
      <Panel>
        <SectionTitle icon="time-outline">Recent Attendance</SectionTitle>
        <SheetList sheets={sheets.slice(0, 5)} compact />
        {sheets.length > 5 && <Button variant="outline" title="View all sheets" onPress={() => router.push('/update')} />}
      </Panel>
    </Screen>
  )
}

const s = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '700', color: colors.navy },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    shadowColor: colors.navy,
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  iconBox: { width: 44, height: 44, borderRadius: 4, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.primary },
})
