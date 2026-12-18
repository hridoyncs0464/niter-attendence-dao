import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { sheetStats } from '../lib/export'
import { formatDate } from '../lib/roster'
import { actions } from '../lib/store'
import type { AttendanceSheet } from '../lib/types'
import { colors } from '../theme'
import { Muted } from './ui'

function confirmDelete(sheet: AttendanceSheet) {
  const message = `Delete attendance for ${sheet.meta.course || 'this class'} on ${formatDate(sheet.meta.heldOnDate)}?`
  if (Platform.OS === 'web') {
    if (window.confirm(message)) actions.deleteSheet(sheet.id)
    return
  }
  Alert.alert('Delete sheet', message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => actions.deleteSheet(sheet.id) },
  ])
}

export function SheetList({ sheets, compact }: { sheets: AttendanceSheet[]; compact?: boolean }) {
  if (sheets.length === 0) return <Muted>No attendance sheets yet. Start with Class Attendance Entry.</Muted>

  return (
    <View style={{ gap: 10 }}>
      {sheets.map((sheet) => {
        const s = sheetStats(sheet)
        return (
          <View key={sheet.id} style={st.card}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open ${sheet.meta.course}`}
              onPress={() => router.push({ pathname: '/update/[id]', params: { id: sheet.id } })}
              style={{ flex: 1, gap: 2 }}
            >
              <Text style={st.course} numberOfLines={2}>
                {sheet.meta.course || 'Untitled course'}
              </Text>
              <Text style={st.meta}>
                {`${formatDate(sheet.meta.heldOnDate)}${sheet.meta.timeSlot ? ` · ${sheet.meta.timeSlot}` : ''}`}
              </Text>
              <Text style={st.meta}>
                {`Present ${s.present}/${s.total} · ${s.rate.toFixed(0)}%`}
                <Text style={{ color: sheet.status === 'final' ? colors.primary : colors.muted, fontWeight: '600' }}>
                  {sheet.status === 'final' ? ' · Final' : ' · Draft'}
                </Text>
              </Text>
            </Pressable>
            {!compact && (
              <Pressable accessibilityRole="button" accessibilityLabel="Delete sheet" hitSlop={10} onPress={() => confirmDelete(sheet)}>
                <Ionicons name="trash-outline" size={20} color={colors.destructive} />
              </Pressable>
            )}
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </View>
        )
      })}
    </View>
  )
}

const st = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
    backgroundColor: colors.card,
  },
  course: { color: colors.primary, fontWeight: '700', fontSize: 15, lineHeight: 20 },
  meta: { color: colors.muted, fontSize: 13, lineHeight: 19 },
})
