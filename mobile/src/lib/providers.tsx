import { useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppState, Appearance, Platform, View } from 'react-native';
import { useStore } from 'zustand';
import * as SystemUI from 'expo-system-ui';
import { appearanceSettings } from '../stores/appearance';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { authSession } from '../services/runtime';
import { useAuth } from '../hooks/use-auth';
import { LoadingState } from '../components/States';
import { useColors, useAppThemeMode } from './theme';
export function AppProviders({ children }: { children: ReactNode }) {
  const mode = useAppThemeMode();
  const colors = useColors();
  useEffect(() => {
    void appearanceSettings.hydrate();
  }, []);
  useEffect(() => {
    if (Platform.OS !== 'web') Appearance.setColorScheme(mode);
    void SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [mode, colors.background]);
  const [query] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, staleTime: 30000 },
          mutations: { retry: false },
        },
      }),
  );
  useEffect(() => {
    void authSession.restore();
    const unsubscribe = authSession.store.subscribe((state) => {
      if (state.status === 'guest' || state.status === 'signing-in') {
        void query.cancelQueries();
        query.clear();
      }
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && authSession.peek()) void authSession.refresh().catch(() => {});
    });
    return () => {
      unsubscribe();
      subscription.remove();
    };
  }, [query]);
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={query}>{children}</QueryClientProvider>
    </SafeAreaProvider>
  );
}
export function SessionBoundary({ children }: { children: ReactNode }) {
  const colors = useColors();

  const auth = useAuth();
  const hydrated = useStore(appearanceSettings.store, (state) => state.hydrated);
  if (!hydrated || auth.status === 'restoring')
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          padding: 24,
          backgroundColor: colors.background,
        }}
      >
        <LoadingState label="Đang kiểm tra phiên an toàn…" />
      </View>
    );
  return children;
}
