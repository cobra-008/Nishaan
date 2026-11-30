// Expo Router root layout — Nishan 2.0
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Colors } from '../src/theme/tokens';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.appBackground },
            animation: 'slide_from_right',
          }}
        >
          {/* Legacy direct routes */}
          <Stack.Screen name="index" />
          <Stack.Screen name="viewer" />
          <Stack.Screen name="scanner" options={{ animation: 'fade' }} />
          <Stack.Screen name="privacy" />
          <Stack.Screen name="permission" />

          {/* Nishan 2.0 — tabs group */}
          <Stack.Screen name="tabs" options={{ animation: 'fade' }} />

          {/* Nishan 2.0 — standalone screens */}
          <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="wispr-setup" />
          <Stack.Screen name="diagnostics" />
          <Stack.Screen name="help" />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

