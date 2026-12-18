import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useState, type ReactNode } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'
import {
  AC_BLOCK_OPTIONS,
  formatHeldInSelection,
  formatRoomLocation,
  LEVEL_OPTIONS,
  parseHeldInSelection,
  parseRoomLocation,
  REQUIRED,
  STUDENT_FIELDS,
  TEACHER_FIELDS,
  TERM_OPTIONS,
  type FieldKey,
} from '../lib/config'
import { actions } from '../lib/store'
import type { Mode, OptionLists, SheetMeta } from '../lib/types'
import { colors } from '../theme'
import { Button, Field, Input, Select, styles } from './ui'

interface Props {
  mode: Mode
  meta: SheetMeta
  options: OptionLists
  errors: Set<FieldKey>
  onChange: (key: FieldKey, value: string) => void
  children?: ReactNode
}

export function MetaForm({ mode, meta, options, errors, onChange, children }: Props) {
  const fields = mode === 'teacher' ? TEACHER_FIELDS : STUDENT_FIELDS
  const required = new Set(REQUIRED[mode])
  const [addingCourse, setAddingCourse] = useState(false)
  const [newCourse, setNewCourse] = useState('')

  return (
    <View style={{ gap: 14 }}>
      {fields.map((f) => {
        const error = errors.has(f.key)
        const fieldValue = meta[f.key]
        const fieldOptions = f.options ? options[f.options] : []
        const optionsWithCurrent = fieldValue && !fieldOptions.includes(fieldValue) ? [fieldValue, ...fieldOptions] : fieldOptions
        return (
          <Field key={f.key} label={f.label} required={required.has(f.key)} error={error}>
            {f.kind === 'acRoom' ? (
              <AcRoomField value={fieldValue} onChange={(v) => onChange(f.key, v)} />
            ) : f.kind === 'levelTerm' ? (
              <LevelTermSelect value={fieldValue} error={error} onChange={(v) => onChange(f.key, v)} />
            ) : f.kind === 'select' && f.options ? (
              <Select
                title={f.label}
                value={fieldValue}
                options={optionsWithCurrent}
                disabled={f.key === 'program'}
                onChange={(v) => onChange(f.key, v)}
                error={error}
              />
            ) : f.kind === 'date' ? (
              Platform.OS === 'web' ? (
                <Input
                  value={fieldValue}
                  onChangeText={(v) => onChange(f.key, v)}
                  error={error}
                  placeholder="YYYY-MM-DD"
                  keyboardType="numbers-and-punctuation"
                  autoCapitalize="none"
                  maxLength={10}
                  accessibilityLabel={f.label}
                />
              ) : (
                <DateField
                  label={f.label}
                  value={fieldValue}
                  clearable={f.key === 'scheduleDate'}
                  onChange={(v) => onChange(f.key, v)}
                />
              )
            ) : (
              <Input
                value={meta[f.key]}
                onChangeText={(v) => onChange(f.key, v)}
                error={error}
                placeholder={f.label}
                autoCapitalize="words"
                accessibilityLabel={f.label}
              />
            )}
            {f.key === 'course' &&
              (addingCourse ? (
                <View style={{ gap: 8 }}>
                  <Input
                    value={newCourse}
                    onChangeText={setNewCourse}
                    placeholder="Title : Code : Credit (Section)"
                    accessibilityLabel="New course"
                    autoFocus
                  />
                  <View style={styles.row}>
                    <Button
                      compact
                      title="Add Course"
                      disabled={!newCourse.trim()}
                      onPress={() => {
                        actions.addOption('courses', newCourse)
                        onChange('course', newCourse.trim())
                        setNewCourse('')
                        setAddingCourse(false)
                      }}
                    />
                    <Button compact variant="outline" title="Cancel" onPress={() => setAddingCourse(false)} />
                  </View>
                </View>
              ) : (
                <Pressable accessibilityRole="button" onPress={() => setAddingCourse(true)} hitSlop={6}>
                  <Text style={{ color: colors.link, fontSize: 14, fontWeight: '500' }}>{'+ Add New Course'}</Text>
                </Pressable>
              ))}
          </Field>
        )
      })}
      {children}
    </View>
  )
}

function AcRoomField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { acBlock, roomNumber } = parseRoomLocation(value)

  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1 }}>
        <Select
          title="AC block (optional)"
          placeholder="AC1 / AC2"
          value={acBlock}
          options={AC_BLOCK_OPTIONS}
          onChange={(selectedBlock) => onChange(formatRoomLocation(selectedBlock, roomNumber))}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Input
          value={roomNumber}
          onChangeText={(number) => onChange(formatRoomLocation(acBlock, number))}
          placeholder="Room number"
          accessibilityLabel="Room number (optional)"
        />
      </View>
    </View>
  )
}

function LevelTermSelect({
  value,
  error,
  onChange,
}: {
  value: string
  error: boolean
  onChange: (value: string) => void
}) {
  const { level, term } = parseHeldInSelection(value)

  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1 }}>
        <Select
          title="Level"
          placeholder="Level"
          value={level}
          options={LEVEL_OPTIONS.map((option) => ({ label: `Level ${option}`, value: option }))}
          onChange={(selectedLevel) => onChange(formatHeldInSelection(selectedLevel, term))}
          error={error}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Select
          title="Term"
          placeholder="Term"
          value={term}
          options={TERM_OPTIONS.map((option) => ({ label: `Term ${option}`, value: option }))}
          onChange={(selectedTerm) => onChange(formatHeldInSelection(level, selectedTerm))}
          error={error}
        />
      </View>
    </View>
  )
}

function DateField({
  label,
  value,
  clearable,
  onChange,
}: {
  label: string
  value: string
  clearable: boolean
  onChange: (value: string) => void
}) {
  const [iosPickerVisible, setIosPickerVisible] = useState(false)
  const date = parseDate(value)

  function openPicker() {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: date,
        mode: 'date',
        onValueChange: (_event, selectedDate) => onChange(formatDate(selectedDate)),
      })
      return
    }
    setIosPickerVisible(true)
  }

  return (
    <View style={{ gap: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || 'No date selected'}`}
        accessibilityHint="Open date picker"
        onPress={openPicker}
        style={[styles.input, styles.select]}
      >
        <Text style={{ flex: 1, fontSize: 16, color: value ? colors.foreground : colors.muted }}>
          {value || 'Select date'}
        </Text>
        <Ionicons name="calendar-outline" size={18} color={colors.muted} />
      </Pressable>
      {Platform.OS === 'ios' && iosPickerVisible && (
        <DateTimePicker
          value={date}
          mode="date"
          display="inline"
          onValueChange={(_event, selectedDate) => {
            onChange(formatDate(selectedDate))
            setIosPickerVisible(false)
          }}
          onDismiss={() => setIosPickerVisible(false)}
        />
      )}
      {clearable && value ? (
        <Button compact variant="outline" icon="close" title="Clear schedule date" onPress={() => onChange('')} />
      ) : null}
    </View>
  )
}

function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : new Date()
}

function formatDate(value: Date) {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
