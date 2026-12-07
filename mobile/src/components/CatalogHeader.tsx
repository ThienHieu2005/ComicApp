import { useMemo } from 'react';
import { Link } from 'expo-router';
import { Search, CalendarCheck } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useColors } from '../lib/theme';

export function CatalogHeader() {
  const colors = useColors();
  const styles = useStyles();

  return (
    <View style={styles.row}>
      <Link href="/search" asChild>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tìm kiếm truyện"
          style={styles.search}
        >
          <Search size={16} color={colors.ink} />
          <Text style={styles.label}>Tìm kiếm truyện</Text>
        </Pressable>
      </Link>
      <Link href="/wallet" asChild>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Điểm danh và nhiệm vụ"
          style={styles.checkin}
        >
          <CalendarCheck size={18} color={colors.ink} />
        </Pressable>
      </Link>
    </View>
  );
}
const useStyles = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48 },
        search: {
          flex: 1,
          minHeight: 48,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-start',
          paddingHorizontal: 14,
          backgroundColor: colors.surface,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: colors.border,
          gap: 10,
        },
        label: { color: colors.ink, fontSize: 13, fontWeight: '600' },
        checkin: {
          width: 44,
          height: 44,
          borderRadius: 22,
          borderWidth: 1,
          borderColor: colors.border,
          alignItems: 'center',
          justifyContent: 'center',
        },
      }),
    [colors],
  );
};
