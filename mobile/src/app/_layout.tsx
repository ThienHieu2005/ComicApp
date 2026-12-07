import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppProviders, SessionBoundary } from '../lib/providers';
import { useColors, useAppThemeMode } from '../lib/theme';
export default function RootLayout() {
  const colors = useColors();
  const mode = useAppThemeMode();

  return (
    <AppProviders>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <SessionBoundary>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
          <Stack.Screen name="forgot-password" />
          <Stack.Screen name="search" />
          <Stack.Screen name="story/[id]" />
          <Stack.Screen name="reader/[id]" />
          <Stack.Screen name="account" />
          <Stack.Screen name="history" />
          <Stack.Screen name="bookmarks" />
          <Stack.Screen name="wallet" />
          <Stack.Screen name="feedback/[id]" />
        </Stack>
      </SessionBoundary>
    </AppProviders>
  );
}
