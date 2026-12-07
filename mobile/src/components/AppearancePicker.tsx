import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Moon, Sun } from 'lucide-react-native';
import { useStore } from 'zustand';
import { appearanceSettings } from '../stores/appearance';
import { useColors } from '../lib/theme';

export function AppearancePicker() {
  const { mode, hydrated, notice } = useStore(appearanceSettings.store);
  const colors = useColors();
  useEffect(() => {
    void appearanceSettings.hydrate();
  }, []);
  return (
    <View style={{ gap: 10 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 12,
          paddingVertical: 14,
          paddingHorizontal: 16,
          borderRadius: 16,
          backgroundColor: colors.surface,
        }}
      >
        <Text
          accessibilityRole="header"
          style={{ color: colors.ink, fontSize: 14, fontWeight: '600' }}
        >
          Giao diện
        </Text>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Giao diện ứng dụng"
          style={{
            flexDirection: 'row',
            padding: 3,
            gap: 3,
            borderRadius: 13,
            backgroundColor: colors.elevated,
          }}
        >
          {(
            [
              { value: 'light', label: 'Sáng', Icon: Sun },
              { value: 'dark', label: 'Tối', Icon: Moon },
            ] as const
          ).map(({ value, label, Icon }) => (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityLabel={`Giao diện ${label.toLowerCase()}`}
              aria-checked={mode === value}
              aria-disabled={!hydrated}
              accessibilityState={{ checked: mode === value, disabled: !hydrated }}
              disabled={!hydrated}
              onPress={() => appearanceSettings.setMode(value)}
              style={{
                minWidth: 78,
                minHeight: 44,
                paddingHorizontal: 12,
                paddingVertical: 9,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                opacity: hydrated ? 1 : 0.5,
                backgroundColor: mode === value ? colors.surface : 'transparent',
              }}
            >
              <Icon size={16} color={mode === value ? colors.primaryForeground : colors.muted} />
              <Text
                style={{
                  color: mode === value ? colors.ink : colors.muted,
                  fontSize: 13,
                  fontWeight: mode === value ? '600' : '400',
                }}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      {notice && (
        <Text
          accessibilityRole="alert"
          style={{ color: colors.danger, fontSize: 12, lineHeight: 19 }}
        >
          {notice}
        </Text>
      )}
    </View>
  );
}
