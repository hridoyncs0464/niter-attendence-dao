import Ionicons from '@expo/vector-icons/Ionicons'
import { useState, type ComponentProps, type ReactNode } from 'react'
import {
  FlatList,
  Modal,
  Pressable,
    Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, radius } from '../theme'

export type IconName = ComponentProps<typeof Ionicons>['name']

export function Screen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.screenContent, { paddingBottom: insets.bottom + 32 }]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
      <Credits />
    </ScrollView>
  )
}

const CONTACT_EMAIL = 'rashedulislam13@niter.edu.bd'

function Credits() {
  return (
    <View style={styles.credits}>
      <Text style={styles.creditsTitle}>Made by Md. Rashedul Islam Hridoy</Text>
      <Text style={styles.creditsText}>Offline attendance, made simple.</Text>
      <Text style={styles.creditsText}>Report a bug, issue, or suggestion:</Text>
      <Text
        accessibilityRole="link"
        onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`)}
        style={styles.creditsLink}
      >
        {CONTACT_EMAIL}
      </Text>
    </View>
  )
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>
}

export function SectionTitle({ icon, children }: { icon?: IconName; children: ReactNode }) {
  return (
    <View style={styles.sectionTitle}>
      {icon && <Ionicons name={icon} size={20} color={colors.primary} />}
      <Text style={styles.sectionTitleText} accessibilityRole="header">
        {children}
      </Text>
    </View>
  )
}

export function Label({ children, required }: { children: ReactNode; required?: boolean }) {
  return (
    <Text style={styles.label}>
      {children}
      {required && <Text style={{ color: colors.destructive }}>{' *'}</Text>}
    </Text>
  )
}

export function Field({ label, required, error, children }: { label: string; required?: boolean; error?: boolean; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Label required={required}>{label}</Label>
      {children}
      {error && <Text style={styles.error}>{`${label} is required`}</Text>}
    </View>
  )
}

export function Input({ error, style, multiline, ...props }: TextInputProps & { error?: boolean }) {
  return (
    <TextInput
      placeholderTextColor="#8b8f9a"
      multiline={multiline}
      textAlignVertical={multiline ? 'top' : 'center'}
      style={[styles.input, multiline && styles.textarea, error && styles.inputError, style]}
      {...props}
    />
  )
}

type Variant = 'primary' | 'outline' | 'info' | 'danger' | 'whatsapp' | 'ghost'

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
  compact,
}: {
  title: string
  onPress: () => void
  variant?: Variant
  icon?: IconName
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  compact?: boolean
}) {
  const v = VARIANTS[variant]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        { backgroundColor: v.bg, borderColor: v.border },
        pressed && { opacity: 0.8 },
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={compact ? 16 : 18} color={v.fg} />}
      <Text style={[styles.buttonText, compact && { fontSize: 14 }, { color: v.fg }]}>{title}</Text>
    </Pressable>
  )
}

const VARIANTS: Record<Variant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.primary, fg: colors.primaryForeground, border: colors.primary },
  outline: { bg: colors.card, fg: colors.primary, border: colors.input },
  info: { bg: colors.info, fg: colors.infoForeground, border: colors.info },
  danger: { bg: colors.destructive, fg: '#ffffff', border: colors.destructive },
  whatsapp: { bg: colors.whatsapp, fg: '#ffffff', border: colors.whatsapp },
  ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
}

export function Select({
  value,
  options,
  onChange,
  placeholder = 'Select',
  error,
  title,
  disabled = false,
}: {
  value: string
  options: { label: string; value: string }[] | string[]
  onChange: (v: string) => void
  placeholder?: string
  error?: boolean
  title?: string
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const insets = useSafeAreaInsets()
  const items = options.map((o) => (typeof o === 'string' ? { label: o, value: o } : o))
  const selected = items.find((i) => i.value === value)
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title ?? placeholder}: ${selected?.label ?? 'not selected'}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[styles.input, styles.select, error && styles.inputError, disabled && { opacity: 0.6 }]}
      >
        <Text style={[styles.selectText, !selected && { color: '#8b8f9a' }]} numberOfLines={1}>
          {selected?.label ?? placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{title ?? placeholder}</Text>
            <Pressable onPress={() => setOpen(false)} accessibilityLabel="Close" hitSlop={10}>
              <Ionicons name="close" size={22} color={colors.foreground} />
            </Pressable>
          </View>
          <FlatList
            data={items}
            keyExtractor={(i) => i.value || '__empty'}
            renderItem={({ item }) => {
              const active = item.value === value
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    onChange(item.value)
                    setOpen(false)
                  }}
                  style={[styles.option, active && { backgroundColor: colors.accent }]}
                >
                  <Text style={[styles.optionText, active && { color: colors.primary, fontWeight: '600' }]}>{item.label}</Text>
                  {active && <Ionicons name="checkmark" size={18} color={colors.primary} />}
                </Pressable>
              )
            }}
          />
        </View>
      </Modal>
    </>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { key: T; label: string }[]; value: T; onChange: (t: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} accessibilityRole="tablist">
      {tabs.map((t) => {
        const active = t.key === value
        return (
          <Pressable
            key={t.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(t.key)}
            style={[styles.tab, active && styles.tabActive]}
          >
            <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'error' }) {
  return (
    <View
      accessibilityRole="alert"
      style={[styles.notice, tone === 'error' && { backgroundColor: '#fde8ec' }]}
    >
      <Text style={[styles.noticeText, tone === 'error' && { color: colors.destructive }]}>{children}</Text>
    </View>
  )
}

export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<any> }) {
  return <Text style={[styles.muted, style]}>{children}</Text>
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenContent: { padding: 14, gap: 14, maxWidth: 760, width: '100%', alignSelf: 'center' },
  credits: {
    marginTop: 12,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    alignItems: 'center',
    gap: 4,
  },
  creditsTitle: { color: colors.foreground, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  creditsText: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  creditsLink: { color: colors.primary, fontSize: 14, textDecorationLine: 'underline', textAlign: 'center' },
  panel: {
    backgroundColor: colors.card,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 14,
    shadowColor: colors.navy,
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitleText: { fontSize: 16, fontWeight: '700', color: colors.foreground },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.foreground },
  error: { fontSize: 12, color: colors.destructive },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    fontSize: 16,
    color: colors.foreground,
  },
  textarea: { minHeight: 120, paddingVertical: 10, fontFamily: 'monospace', fontSize: 14, lineHeight: 21 },
  inputError: { borderColor: colors.destructive },
  select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  selectText: { flex: 1, fontSize: 16, color: colors.foreground },
  button: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: radius,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonCompact: { minHeight: 38, paddingHorizontal: 12 },
  buttonText: { fontSize: 16, fontWeight: '600' },
  backdrop: { flex: 1, backgroundColor: 'rgba(16,40,75,0.45)' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 14, borderTopRightRadius: 14, maxHeight: '70%' },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: colors.foreground, flex: 1 },
  option: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  optionText: { fontSize: 15, color: colors.foreground, flex: 1, lineHeight: 21 },
  tabs: { borderBottomWidth: 1, borderBottomColor: colors.border, gap: 2 },
  tab: { paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  tabActive: { borderBottomColor: colors.primary },
  tabText: { fontSize: 14, fontWeight: '500', color: colors.muted },
  tabTextActive: { color: colors.primary, fontWeight: '700' },
  notice: { backgroundColor: colors.accent, borderRadius: radius, paddingHorizontal: 12, paddingVertical: 10 },
  noticeText: { color: colors.primary, fontSize: 14, lineHeight: 21 },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  row: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
})
