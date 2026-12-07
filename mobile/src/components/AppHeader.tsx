import { useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useColors, typography } from '../lib/theme';
export function AppHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <View style={styles.row}>
      <View style={styles.brand}>
        <Image
          source={require('../../assets/book-icon.png')}
          accessibilityLabel="Logo ComicApp"
          style={{ width: 30, height: 30 }}
        />
        <Text style={styles.brandText}>
          ComicApp <Text style={styles.reader}>Đọc theo cách của bạn</Text>
        </Text>
      </View>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={[typography.title, { color: colors.ink }]}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}
const useStyles = () => {
  const colors = useColors();
  return useMemo(
    () =>
      StyleSheet.create({
        row: { gap: 16 },
        brand: { flexDirection: 'row', gap: 9, alignItems: 'center' },
        brandText: { fontSize: 17, fontWeight: '700', color: colors.ink },
        reader: { fontWeight: '400', fontSize: 11, color: colors.muted },
        heading: { gap: 8 },
        subtitle: { fontSize: 9, letterSpacing: 1.2, color: colors.muted, lineHeight: 17 },
      }),
    [colors],
  );
};
