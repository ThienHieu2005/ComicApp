import { Pressable, Text, View } from 'react-native';
import { BookOpen, Check, List } from 'lucide-react-native';
import type { ComicMode } from '../../stores/comic-settings';
import type { ReaderTheme } from './theme';

export function ComicModePicker({
  mode,
  onChange,
  theme,
  notice,
}: {
  mode: ComicMode;
  onChange: (mode: ComicMode) => void;
  theme: ReaderTheme;
  notice: string | null;
}) {
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: theme.text, fontSize: 13, fontWeight: '600' }}>
        Chế độ đọc truyện tranh
      </Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(
          [
            {
              mode: 'vertical',
              label: 'Cuộn dọc',
              detail: 'Đọc liền mạch, vuốt để xem các trang.',
              Icon: List,
            },
            {
              mode: 'paged',
              label: 'Từng trang',
              detail: 'Tập trung một trang, chuyển bằng nút trước / sau.',
              Icon: BookOpen,
            },
          ] as const
        ).map((option) => (
          <Pressable
            key={option.mode}
            accessibilityRole="button"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: mode === option.mode }}
            onPress={() => onChange(option.mode)}
            style={({ pressed }) => ({
              flex: 1,
              alignItems: 'center',
              gap: 7,
              padding: 12,
              minHeight: 72,
              borderWidth: mode === option.mode ? 2 : 1,
              borderRadius: 12,
              borderColor: mode === option.mode ? theme.text : theme.border,
              backgroundColor: theme.background,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <option.Icon size={20} color={theme.text} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text
                style={{ color: theme.text, fontSize: 13, fontWeight: '600', textAlign: 'center' }}
              >
                {option.label}
              </Text>
              <Text
                style={{ color: theme.muted, fontSize: 11, lineHeight: 16, textAlign: 'center' }}
              >
                {option.detail}
              </Text>
            </View>
            {mode === option.mode && (
              <Check
                size={12}
                color={theme.text}
                style={{ position: 'absolute', right: 7, top: 7 }}
              />
            )}
          </Pressable>
        ))}
      </View>
      <Text
        accessibilityRole={notice ? 'alert' : undefined}
        style={{ color: theme.muted, fontSize: 12, lineHeight: 19 }}
      >
        {notice ??
          'Tự động lưu chế độ trên thiết bị. Nhấn biểu tượng phóng to trên ảnh để xem chi tiết.'}
      </Text>
    </View>
  );
}
