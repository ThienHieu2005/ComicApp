import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useColors } from '../../lib/theme';
export function CatalogTabs({ all = false }: { all?: boolean }) {
  const colors = useColors();
  const router = useRouter();
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: 6,
        padding: 4,
        borderRadius: 15,
        backgroundColor: colors.elevated,
      }}
    >
      {[
        { label: 'Đề xuất', value: 'featured' },
        { label: 'Tất cả truyện', value: 'all' },
      ].map((item) => {
        const selected = all === (item.value === 'all');
        return (
          <Pressable
            key={item.value}
            accessibilityRole="button"
            accessibilityLabel={item.value === 'all' ? 'Explore' : 'Đề xuất truyện'}
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) router.replace({ pathname: '/', params: { section: item.value } });
            }}
            style={{
              flex: 1,
              minHeight: 44,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: selected ? colors.surface : 'transparent',
            }}
          >
            <Text
              style={{
                color: selected ? colors.primaryForeground : colors.muted,
                fontSize: 14,
                fontWeight: '600',
              }}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
