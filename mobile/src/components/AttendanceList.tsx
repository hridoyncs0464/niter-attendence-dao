import Ionicons from '@expo/vector-icons/Ionicons'
import { memo } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import type { AttendanceStatus, StudentRecord } from '../lib/types'
import { colors } from '../theme'

interface Props {
  students: StudentRecord[]
  percentages: Map<string, number>
  readOnly?: boolean
  onChange: (index: number, patch: Partial<StudentRecord>) => void
  onRemove: (index: number) => void
  onSetAll: (status: AttendanceStatus) => void
}

export function AttendanceList({ students, percentages, readOnly, onChange, onRemove, onSetAll }: Props) {
  const allPresent = students.length > 0 && students.every((s) => s.status === 'P')

  return (
    <View style={s.table}>
      <View style={[s.row, s.head]}>
        <Text style={[s.serial, s.headText]}>#</Text>
        <Text style={[s.idCol, s.headText]}>Student ID / Name</Text>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: allPresent, disabled: readOnly }}
          accessibilityLabel="All present"
          disabled={readOnly}
          onPress={() => onSetAll(allPresent ? 'A' : 'P')}
          style={s.allPresent}
        >
          <Ionicons name={allPresent ? 'checkbox' : 'square-outline'} size={18} color={colors.info} />
          <Text style={s.headText}>All</Text>
        </Pressable>
        <Text style={[s.pct, s.headText]}>%</Text>
        <View style={s.del} />
      </View>

      {students.map((student, index) => (
        <AttendanceRow
          key={student.id}
          student={student}
          index={index}
          percentage={percentages.get(student.id)}
          readOnly={readOnly}
          onChange={onChange}
          onRemove={onRemove}
        />
      ))}
    </View>
  )
}

const AttendanceRow = memo(function AttendanceRow({
  student,
  index,
  percentage,
  readOnly,
  onChange,
  onRemove,
}: {
  student: StudentRecord
  index: number
  percentage?: number
  readOnly?: boolean
  onChange: Props['onChange']
  onRemove: Props['onRemove']
}) {
  const present = student.status === 'P'
  const pct = percentage ?? (present ? 100 : 0)

  return (
    <View style={[s.row, index % 2 === 1 && { backgroundColor: colors.rowAlt }]}>
      <Text style={s.serial}>{index + 1}</Text>
      <View style={s.idCol}>
        <Text style={s.id}>{student.id}</Text>
        {student.oldBatch && <Text style={s.oldBatch}>{`Old Batch${student.batch ? ` ${student.batch}` : ''}`}</Text>}
        {student.section && <Text style={s.small}>{`Section ${student.section}`}</Text>}
        <TextInput
          value={student.name}
          editable={!readOnly}
          onChangeText={(name) => onChange(index, { name })}
          placeholder="Add name"
          placeholderTextColor="#8b8f9a"
          accessibilityLabel={`Name for ${student.id}`}
          style={s.name}
        />
      </View>
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: present, disabled: readOnly }}
        accessibilityLabel={`${student.id} ${present ? 'present' : 'absent'}`}
        disabled={readOnly}
        onPress={() => onChange(index, { status: present ? 'A' : 'P' })}
        style={[s.toggle, { backgroundColor: present ? colors.info : colors.destructive }]}
      >
        {present ? (
          <>
            <Text style={[s.toggleText, { color: colors.infoForeground }]}>P</Text>
            <View style={s.knob} />
          </>
        ) : (
          <>
            <View style={s.knob} />
            <Text style={[s.toggleText, { color: '#ffffff' }]}>A</Text>
          </>
        )}
      </Pressable>
      <Text style={s.pct}>{pct.toFixed(0)}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${student.id}`}
        disabled={readOnly}
        onPress={() => onRemove(index)}
        hitSlop={8}
        style={[s.del, readOnly && { opacity: 0.3 }]}
      >
        <Ionicons name="trash-outline" size={18} color={colors.muted} />
      </Pressable>
    </View>
  )
})

const s = StyleSheet.create({
  table: { borderWidth: 1, borderColor: colors.border, borderRadius: 4, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  head: { backgroundColor: colors.navy, paddingVertical: 10 },
  headText: { color: '#ffffff', fontWeight: '600', fontSize: 13 },
  serial: { width: 26, textAlign: 'center', color: colors.foreground, fontSize: 14 },
  idCol: { flex: 1, minWidth: 0 },
  id: { color: colors.link, fontWeight: '600', fontSize: 15 },
  oldBatch: { color: colors.destructive, fontSize: 11, fontWeight: '600' },
  small: { color: colors.muted, fontSize: 11 },
  name: { fontSize: 12, color: colors.foreground, paddingVertical: 2, paddingHorizontal: 0, minHeight: 24 },
  allPresent: { width: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  toggle: {
    width: 60,
    height: 28,
    borderRadius: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 3,
  },
  toggleText: { flex: 1, textAlign: 'center', fontWeight: '700', fontSize: 13 },
  knob: { width: 22, height: 22, borderRadius: 3, backgroundColor: colors.navy },
  pct: { width: 34, textAlign: 'center', fontSize: 14, color: colors.foreground },
  del: { width: 24, alignItems: 'center' },
})
