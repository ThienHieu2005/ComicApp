import { useMemo } from 'react';
import type { ReactNode, RefObject } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type ViewProps,
  type ScrollViewProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColors, spacing } from '../lib/theme';
export function ScreenContainer({
  children,
  refreshing = false,
  onRefresh,
  scrollRef,
  footer,
  header,
  edgeToEdge = false,
  onScroll,
}: ViewProps & {
  refreshing?: boolean;
  onRefresh?: () => void;
  scrollRef?: RefObject<ScrollView | null>;
  footer?: ReactNode;
  header?: ReactNode;
  edgeToEdge?: boolean;
  onScroll?: ScrollViewProps['onScroll'];
}) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safe}>
      {header}
      <ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={32}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          ) : undefined
        }
      >
        <View style={[styles.body, edgeToEdge && { padding: 0, gap: 0 }]}>{children}</View>
      </ScrollView>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}
const useStyles = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        safe: { flex: 1, backgroundColor: colors.background },
        scroll: { flexGrow: 1, paddingBottom: spacing.xl },
        body: {
          width: '100%',
          maxWidth: 600,
          alignSelf: 'center',
          padding: spacing.md,
          gap: spacing.lg,
        },
        footer: {
          width: '100%',
          maxWidth: 600,
          alignSelf: 'center',
          padding: 12,
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        },
      }),
    [colors],
  );
};
