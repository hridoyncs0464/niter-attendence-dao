import Ionicons from '@expo/vector-icons/Ionicons'
import { Link, Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useHydrated } from '../lib/store'
import { colors } from '../theme'

function HeaderTitle() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Image source={require('../../assets/niter-logo.png')} style={{ width: 30, height: 30 }} accessibilityIgnoresInvertColors alt="NITER Attendance DAO logo" />
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#ffffff', fontSize: 17, fontWeight: '700' }} numberOfLines={1}>
          NITER Attendance DAO
        </Text>
        <Text style={{ color: '#e6e1f5', fontSize: 10 }} numberOfLines={1}>
          Offline attendance, made simple.
        </Text>
      </View>
    </View>
  )
}

export default function RootLayout() {
  const hydrated = useHydrated()

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {hydrated ? (
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.primary },
            headerTintColor: '#ffffff',
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen
            name="index"
            options={{
              headerTitle: () => <HeaderTitle />,
              headerRight: () => (
                <Link href="/settings" asChild>
                  <Pressable accessibilityRole="button" accessibilityLabel="Settings" hitSlop={10} style={{ paddingHorizontal: 6 }}>
                    <Ionicons name="settings-outline" size={22} color="#ffffff" />
                  </Pressable>
                </Link>
              ),
            }}
          />
          <Stack.Screen name="entry" options={{ title: 'Class Attendance Entry' }} />
          <Stack.Screen name="update/index" options={{ title: 'Class Attendance Update' }} />
          <Stack.Screen name="update/[id]" options={{ title: 'Edit Attendance' }} />
          <Stack.Screen name="report" options={{ title: 'Attendance Report' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      )}
    </SafeAreaProvider>
  )
}
