import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { config } from '@/src/config/env';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerTitle: config.appName }}>
        <Stack.Screen name="index" options={{ title: config.appName }} />
      </Stack>
    </SafeAreaProvider>
  );
}
